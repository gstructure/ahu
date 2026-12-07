import { readFileSync } from "node:fs";
import { join } from "node:path";
import { App } from "aws-cdk-lib";
import { Match, Template } from "aws-cdk-lib/assertions";
import { describe, expect, it } from "vitest";
import { AhuApp } from "../lib/app-stack";
import { AhuCoachRelay } from "../lib/coach-relay-stack";
import { AhuData } from "../lib/data-stack";
import { AhuGithub } from "../lib/github-stack";
import { loadSettings } from "../lib/settings";

const ENV = { account: "111111111111", region: "us-east-1" };
function build(over: Record<string, string> = {}) {
  const settings = loadSettings({ AHU_HOSTED_ZONE_ID: "Z123456ABCDEFG", IMAGE_TAG: "abc123", ...over });
  const app = new App({ context: { [`availability-zones:account=${ENV.account}:region=${ENV.region}`]: ["us-east-1a", "us-east-1b"], "@aws-cdk/core:defaultCrossStackReferences": "strong" } });
  const data = new AhuData(app, "AhuData", { env: ENV, settings });
  const web = new AhuApp(app, "AhuApp", { env: ENV, settings, data });
  const gh = new AhuGithub(app, "AhuGithub", { env: ENV, settings });
  return { data: Template.fromStack(data), web: Template.fromStack(web), gh: Template.fromStack(gh) };
}
const t = build();

describe("datos: red y base", () => {
  it("sin NAT (costo) y la base en subredes aisladas, sin acceso público", () => {
    t.data.resourceCountIs("AWS::EC2::NatGateway", 0);
    t.data.hasResourceProperties("AWS::RDS::DBInstance", { PubliclyAccessible: false });
  });
  it("Postgres 16 cifrada, copias de 7 días, protegida contra borrado y de un solo AZ por defecto", () => {
    t.data.hasResourceProperties("AWS::RDS::DBInstance", {
      Engine: "postgres", EngineVersion: Match.stringLikeRegexp("^16"), StorageEncrypted: true, BackupRetentionPeriod: 7,
      DeletionProtection: true, MultiAZ: false, DBInstanceClass: "db.t4g.micro", DeleteAutomatedBackups: false,
    });
  });
  it("la base solo acepta 5432 desde la app; ninguna regla abierta al mundo en la app ni en la base", () => {
    const sgs = t.data.findResources("AWS::EC2::SecurityGroup");
    const open = Object.entries(sgs).filter(([, r]) => (r.Properties.SecurityGroupIngress ?? []).some((i: { CidrIp?: string }) => i.CidrIp === "0.0.0.0/0"));
    expect(open).toHaveLength(1); // solo el balanceador (80 y 443)
    expect(open[0]![1].Properties.SecurityGroupIngress.map((i: { FromPort: number }) => i.FromPort).sort((a: number, b: number) => a - b)).toEqual([80, 443]);
    t.data.hasResourceProperties("AWS::EC2::SecurityGroupIngress", { FromPort: 5432, ToPort: 5432, IpProtocol: "tcp" });
  });
  it("repositorio de imágenes inmutable y con análisis al subir; la clave del panel la genera AWS", () => {
    t.data.hasResourceProperties("AWS::ECR::Repository", { ImageTagMutability: "IMMUTABLE", ImageScanningConfiguration: { ScanOnPush: true } });
    t.data.hasResourceProperties("AWS::SecretsManager::Secret", { Name: "ahu/admin-key", GenerateSecretString: Match.objectLike({ PasswordLength: 40 }) });
  });
  it("correo: identidad del dominio y rebotes/quejas hacia SNS; el responsable recibe los avisos", () => {
    t.data.hasResourceProperties("AWS::SES::EmailIdentity", { EmailIdentity: "ahu.app" });
    t.data.hasResourceProperties("AWS::SES::ConfigurationSetEventDestination", { EventDestination: Match.objectLike({ MatchingEventTypes: Match.arrayWith(["bounce", "complaint"]) }) });
    t.data.hasResourceProperties("AWS::SNS::Subscription", { Protocol: "email", Endpoint: "guillermo@moai.ec" });
  });
});

describe("app: HTTPS, DNS y contenedor", () => {
  it("HTTPS con certificado para www y el raíz; el puerto 80 redirige; el raíz redirige (301) a www; HSTS", () => {
    t.web.hasResourceProperties("AWS::CertificateManager::Certificate", { DomainName: "www.ahu.app", SubjectAlternativeNames: ["ahu.app"], ValidationMethod: "DNS" });
    t.web.hasResourceProperties("AWS::ElasticLoadBalancingV2::Listener", { Port: 80, DefaultActions: [Match.objectLike({ Type: "redirect", RedirectConfig: Match.objectLike({ Protocol: "HTTPS", Port: "443", StatusCode: "HTTP_301" }) })] });
    t.web.hasResourceProperties("AWS::ElasticLoadBalancingV2::ListenerRule", { Conditions: [Match.objectLike({ HostHeaderConfig: { Values: ["ahu.app"] } })], Actions: [Match.objectLike({ RedirectConfig: Match.objectLike({ Host: "www.ahu.app", StatusCode: "HTTP_301" }) })] });
    t.web.hasResourceProperties("AWS::ElasticLoadBalancingV2::Listener", { Port: 443, ListenerAttributes: Match.arrayWith([Match.objectLike({ Key: "routing.http.response.strict_transport_security.header_value" })]) });
    t.web.hasResourceProperties("AWS::ElasticLoadBalancingV2::LoadBalancer", { LoadBalancerAttributes: Match.arrayWith([Match.objectLike({ Key: "deletion_protection.enabled", Value: "true" }), Match.objectLike({ Key: "routing.http.drop_invalid_header_fields.enabled", Value: "true" })]) });
  });
  it("el balanceador comprueba /api/ready", () => {
    t.web.hasResourceProperties("AWS::ElasticLoadBalancingV2::TargetGroup", { HealthCheckPath: "/api/ready", Port: 3001 });
  });
  it("DNS: registros de www y del raíz hacia el balanceador", () => {
    t.web.hasResourceProperties("AWS::Route53::RecordSet", { Name: "www.ahu.app.", Type: "A" });
    t.web.hasResourceProperties("AWS::Route53::RecordSet", { Name: "ahu.app.", Type: "A" });
  });
  it("el contenedor: URL pública correcta, TLS verificado a la base, y SIN banderas de demostración", () => {
    const def = Object.values(t.web.findResources("AWS::ECS::TaskDefinition"))[0]!.Properties.ContainerDefinitions[0];
    const env = Object.fromEntries(def.Environment.map((e: { Name: string; Value: string }) => [e.Name, e.Value]));
    expect(env).toMatchObject({ NODE_ENV: "production", AHU_APP_URL: "https://www.ahu.app", AHU_DB_SSL: "verify", AHU_TRUST_PROXY: "1", AHU_SES_CONFIG_SET: "ahu-correo" });
    expect(Object.keys(env)).not.toContain("AHU_ALLOW_DEMO"); expect(Object.keys(env)).not.toContain("AHU_REVIEW_ANY_DAY");
    expect(Object.keys(env).join(" ")).not.toMatch(/PASSWORD|ADMIN_KEY/);
  });
  it("las credenciales vienen de Secrets Manager, nunca en texto plano", () => {
    const def = Object.values(t.web.findResources("AWS::ECS::TaskDefinition"))[0]!.Properties.ContainerDefinitions[0];
    expect(def.Secrets.map((x: { Name: string }) => x.Name).sort()).toEqual(["AHU_ADMIN_KEY", "DB_HOST", "DB_NAME", "DB_PASSWORD", "DB_PORT", "DB_USER"]);
  });
  it("el despliegue es seguro: reversión automática y nunca menos de una tarea sana", () => {
    t.web.hasResourceProperties("AWS::ECS::Service", { DeploymentConfiguration: Match.objectLike({ MinimumHealthyPercent: 100, MaximumPercent: 200, DeploymentCircuitBreaker: { Enable: true, Rollback: true } }) });
  });
});

describe("permisos del rol de la tarea (mínimos)", () => {
  it("solo enviar correo desde la identidad del dominio y su conjunto; sin comodines", () => {
    const stmts = JSON.stringify(Object.values(t.web.findResources("AWS::IAM::Policy")).flatMap((p) => p.Properties.PolicyDocument.Statement));
    expect(stmts).toContain("ses:SendEmail"); expect(stmts).toContain("identity/ahu.app"); expect(stmts).not.toContain("bedrock:"); // sin modelo configurado
  });
  it("con modelo de Bedrock: solo InvokeModel de ese modelo", () => {
    const b = build({ AHU_COACH_MODEL_ID: "us.anthropic.claude-sonnet-4-6" });
    const stmts = Object.values(b.web.findResources("AWS::IAM::Policy")).flatMap((p) => p.Properties.PolicyDocument.Statement);
    const bed = stmts.filter((s: { Action: string | string[] }) => JSON.stringify(s.Action).includes("bedrock"));
    expect(bed).toHaveLength(1); expect(bed[0].Action).toBe("bedrock:InvokeModel");
    expect(JSON.stringify(bed[0].Resource)).toContain("foundation-model/anthropic.claude-sonnet-4-6"); expect(JSON.stringify(bed[0].Resource)).not.toMatch(/"\*"/);
    const env = Object.values(b.web.findResources("AWS::ECS::TaskDefinition"))[0]!.Properties.ContainerDefinitions[0].Environment.map((e: { Name: string }) => e.Name);
    expect(env).toContain("AHU_COACH_MODEL_ID");
  });
});

describe("seguridad perimetral y observabilidad", () => {
  it("WAF asociado al balanceador, con reglas administradas y límite por IP; se puede desactivar", () => {
    t.web.hasResourceProperties("AWS::WAFv2::WebACL", { Scope: "REGIONAL", Rules: Match.arrayWith([Match.objectLike({ Name: "LimitePorIp" })]) });
    t.web.resourceCountIs("AWS::WAFv2::WebACLAssociation", 1);
    expect(build({ AHU_ENABLE_WAF: "0" }).web.findResources("AWS::WAFv2::WebACL")).toEqual({});
  });
  it("alarmas clave con aviso al responsable: correo caído, app caída, 5xx, base, errores y coach", () => {
    const names = Object.values(t.web.findResources("AWS::CloudWatch::Alarm")).map((a) => a.Properties.AlarmName).sort();
    expect(names).toEqual(expect.arrayContaining(["ahu-correo-falla", "ahu-sin-tareas-sanas", "ahu-5xx-app", "ahu-espacio-base", "ahu-errores-app", "ahu-coach-falla", "ahu-cpu-base", "ahu-conexiones-base"]));
    for (const a of Object.values(t.web.findResources("AWS::CloudWatch::Alarm"))) expect(a.Properties.AlarmActions).toHaveLength(1);
    t.web.hasResourceProperties("AWS::Logs::MetricFilter", { FilterPattern: '{ $.event = "mail_send_failed" }' });
  });
  it("registros con retención de 90 días", () => {
    t.web.hasResourceProperties("AWS::Logs::LogGroup", { LogGroupName: "/ahu/app", RetentionInDays: 90 });
  });
});

describe("GitHub: despliegue sin llaves", () => {
  it("solo este repositorio y solo desde el entorno «produccion» pueden asumir el rol", () => {
    t.gh.hasResourceProperties("AWS::IAM::Role", { RoleName: "ahu-github-deploy", AssumeRolePolicyDocument: Match.objectLike({ Statement: [Match.objectLike({ Condition: { StringEquals: Match.objectLike({ "token.actions.githubusercontent.com:sub": "repo:gstructure/ahu:environment:produccion" }) } })] }) });
  });
  it("el rol solo asume los roles de CDK, publica en el repositorio «ahu» y lee el estado (sin permisos de administrador)", () => {
    const stmts = Object.values(t.gh.findResources("AWS::IAM::Policy")).flatMap((p) => p.Properties.PolicyDocument.Statement);
    const text = JSON.stringify(stmts);
    expect(text).toContain("role/cdk-*"); expect(text).not.toContain('"Action":"*"'); expect(text).not.toContain("AdministratorAccess");
  });
});

describe("relevo del coach para la vista previa", () => {
  const app = new App();
  const stack = new AhuCoachRelay(app, "AhuCoachRelay", { env: ENV, modelId: "us.anthropic.claude-sonnet-4-6", bedrockRegion: "us-east-1", allowedOrigin: "https://main.x.amplifyapp.com" });
  const r = Template.fromStack(stack);
  it("función con URL pública solo para POST desde la vista previa y sin concurrencia reservada por defecto", () => {
    r.hasResourceProperties("AWS::Lambda::Url", { AuthType: "NONE", Cors: Match.objectLike({ AllowMethods: ["POST"], AllowOrigins: ["https://main.x.amplifyapp.com"] }) });
    const fn = Object.values(r.findResources("AWS::Lambda::Function"))[0]!;
    expect(fn.Properties.ReservedConcurrentExecutions).toBeUndefined();
  });
  it("con tope opcional, lo reserva", () => {
    const t2 = Template.fromStack(new AhuCoachRelay(new App(), "R2", { env: ENV, modelId: "us.anthropic.claude-sonnet-4-6", bedrockRegion: "us-east-1", allowedOrigin: "https://main.x.amplifyapp.com", maxConcurrency: 3 }));
    t2.hasResourceProperties("AWS::Lambda::Function", { ReservedConcurrentExecutions: 3 });
  });
  it("su rol solo puede invocar ese modelo, sin comodines", () => {
    const pol = JSON.stringify(r.findResources("AWS::IAM::Policy"));
    expect(pol).toContain("bedrock:InvokeModel"); expect(pol).toContain("foundation-model/anthropic.claude-sonnet-4-6");
    expect(pol).not.toMatch(/"Resource":\s*"\*"/);
  });
});

describe("workflow del coach real (sin terminal)", () => {
  const wf = readFileSync(join(__dirname, "..", "..", ".github", "workflows", "coach.yml"), "utf8");
  it("corre en cada cambio a main que toque el coach y a mano, con modo de solo validar", () => {
    expect(wf).toMatch(/push:\s*\n\s*branches: \[main\]/);
    for (const p of ["infra/bin/coach-preview.ts", "apps/api/src/llm.ts", "packages/content/src/coach.ts"]) expect(wf).toContain(p);
    expect(wf).toMatch(/workflow_dispatch:/);
    expect(wf).toMatch(/solo_validar/);
  });
  it("usa el rol OIDC de desplegar.yml y escribe VITE_COACH_RELAY_URL en Amplify", () => {
    expect(wf).toContain("role/ahu-github-deploy");
    expect(wf).toContain("VITE_COACH_RELAY_URL");
    expect(wf).toMatch(/aws amplify start-job/);
  });
  it("si falta algo de AWS falla con un mensaje claro en español (la cuenta, el rol, Amplify)", () => {
    for (const m of ["Falta la variable AHU_AWS_ACCOUNT_ID", "No pude entrar a AWS", "No pude abrir Amplify"]) expect(wf).toContain(m);
    expect(wf).toMatch(/::error title=/);
  });
  it("no deja credenciales en el archivo", () => { expect(wf).not.toMatch(/AKIA[0-9A-Z]{12}|aws_secret_access_key/i); });
});
