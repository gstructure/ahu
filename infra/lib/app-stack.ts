import { Duration, Stack, type StackProps } from "aws-cdk-lib";
import * as acm from "aws-cdk-lib/aws-certificatemanager";
import * as cw from "aws-cdk-lib/aws-cloudwatch";
import * as cwActions from "aws-cdk-lib/aws-cloudwatch-actions";
import * as ecs from "aws-cdk-lib/aws-ecs";
import * as elbv2 from "aws-cdk-lib/aws-elasticloadbalancingv2";
import * as iam from "aws-cdk-lib/aws-iam";
import * as logs from "aws-cdk-lib/aws-logs";
import * as route53 from "aws-cdk-lib/aws-route53";
import * as targets from "aws-cdk-lib/aws-route53-targets";
import * as wafv2 from "aws-cdk-lib/aws-wafv2";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import type { Construct } from "constructs";
import type { AhuData } from "./data-stack";
import type { Settings } from "./settings";

/** La app: tareas de ECS Fargate detrás de un balanceador con HTTPS, DNS, WAF y alarmas. Se despliega con la imagen ya publicada en ECR. */
export class AhuApp extends Stack {
  constructor(scope: Construct, id: string, props: StackProps & { settings: Settings; data: AhuData }) {
    super(scope, id, props);
    const s = props.settings; const d = props.data;
    const baseUrl = `https://${s.appHost}`;

    const logGroup = new logs.LogGroup(this, "Logs", { logGroupName: "/ahu/app", retention: logs.RetentionDays.THREE_MONTHS });
    const cluster = new ecs.Cluster(this, "Cluster", { vpc: d.vpc, clusterName: "ahu" });

    const task = new ecs.FargateTaskDefinition(this, "Task", { cpu: 512, memoryLimitMiB: 1024, runtimePlatform: { cpuArchitecture: ecs.CpuArchitecture.X86_64, operatingSystemFamily: ecs.OperatingSystemFamily.LINUX } });
    // Permisos mínimos del rol de la tarea: enviar el correo de acceso y, si hay modelo configurado, invocar Bedrock.
    task.taskRole.addToPrincipalPolicy(new iam.PolicyStatement({
      actions: ["ses:SendEmail"],
      resources: [d.sesIdentityArn, `arn:aws:ses:${this.region}:${this.account}:configuration-set/${d.sesConfigSetName}`],
    }));
    if (s.bedrockModelId) {
      const isProfile = /^(us|eu|apac|global)\./.test(s.bedrockModelId);
      const baseModel = isProfile ? s.bedrockModelId.replace(/^[a-z]+\./, "") : s.bedrockModelId;
      task.taskRole.addToPrincipalPolicy(new iam.PolicyStatement({
        actions: ["bedrock:InvokeModel"],
        // Un perfil de inferencia puede enrutar a otras regiones: el modelo base se permite en cualquiera, pero solo ese modelo.
        resources: [`arn:aws:bedrock:*::foundation-model/${baseModel}`, ...(isProfile ? [`arn:aws:bedrock:${s.bedrockRegion}:${this.account}:inference-profile/${s.bedrockModelId}`] : [])],
      }));
    }

    const dbSecret = d.db.secret!;
    const container = task.addContainer("app", {
      image: ecs.ContainerImage.fromEcrRepository(d.repo, s.imageTag),
      logging: ecs.LogDrivers.awsLogs({ streamPrefix: "app", logGroup }),
      stopTimeout: Duration.seconds(30),
      portMappings: [{ containerPort: 3001 }],
      environment: {
        NODE_ENV: "production", PORT: "3001",
        AHU_APP_URL: baseUrl, AHU_MAIL_FROM: `Ahú <acceso@${s.domain}>`, AWS_REGION: s.region,
        AHU_TRUST_PROXY: "1", AHU_DB_POOL_MAX: "5", AHU_DB_SSL: "verify", AHU_SES_CONFIG_SET: d.sesConfigSetName,
        ...(s.bedrockModelId ? { AHU_COACH_MODEL_ID: s.bedrockModelId, AHU_BEDROCK_REGION: s.bedrockRegion } : {}),
      },
      // Las credenciales nunca van en texto plano: ECS las toma de Secrets Manager al arrancar.
      secrets: {
        DB_HOST: ecs.Secret.fromSecretsManager(dbSecret, "host"), DB_PORT: ecs.Secret.fromSecretsManager(dbSecret, "port"),
        DB_NAME: ecs.Secret.fromSecretsManager(dbSecret, "dbname"), DB_USER: ecs.Secret.fromSecretsManager(dbSecret, "username"),
        DB_PASSWORD: ecs.Secret.fromSecretsManager(dbSecret, "password"), AHU_ADMIN_KEY: ecs.Secret.fromSecretsManager(d.adminKey),
      },
      healthCheck: { command: ["CMD-SHELL", "node -e \"fetch('http://127.0.0.1:3001/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))\""], interval: Duration.seconds(30), timeout: Duration.seconds(5), retries: 3, startPeriod: Duration.seconds(30) },
    });
    void container;

    const service = new ecs.FargateService(this, "Service", {
      cluster, taskDefinition: task, serviceName: "ahu", desiredCount: s.desiredCount,
      securityGroups: [d.appSg], vpcSubnets: { subnetType: ec2.SubnetType.PUBLIC }, assignPublicIp: true,
      minHealthyPercent: 100, maxHealthyPercent: 200, circuitBreaker: { rollback: true }, healthCheckGracePeriod: Duration.seconds(90),
    });
    const scaling = service.autoScaleTaskCount({ minCapacity: Math.max(1, s.desiredCount), maxCapacity: Math.max(2, s.desiredCount) });
    scaling.scaleOnCpuUtilization("Cpu", { targetUtilizationPercent: 60, scaleInCooldown: Duration.minutes(10), scaleOutCooldown: Duration.minutes(2) });

    // HTTPS: certificado para www y para el dominio raíz; el raíz redirige (301) a www para tener un solo origen.
    const zone = d.zone;
    const cert = new acm.Certificate(this, "Cert", { domainName: s.appHost, subjectAlternativeNames: [s.domain], validation: acm.CertificateValidation.fromDns(zone) });
    const alb = new elbv2.ApplicationLoadBalancer(this, "Alb", { vpc: d.vpc, internetFacing: true, securityGroup: d.albSg, idleTimeout: Duration.seconds(120), dropInvalidHeaderFields: true, deletionProtection: true });
    const https = alb.addListener("Https", { port: 443, certificates: [cert], sslPolicy: elbv2.SslPolicy.RECOMMENDED_TLS, open: false });
    const tg = https.addTargets("App", {
      port: 3001, protocol: elbv2.ApplicationProtocol.HTTP, targets: [service], deregistrationDelay: Duration.seconds(30),
      healthCheck: { path: "/api/ready", interval: Duration.seconds(30), timeout: Duration.seconds(10), healthyThresholdCount: 2, unhealthyThresholdCount: 3 },
    });
    https.addAction("RaizAWww", {
      priority: 1, conditions: [elbv2.ListenerCondition.hostHeaders([s.domain])],
      action: elbv2.ListenerAction.redirect({ host: s.appHost, protocol: "HTTPS", port: "443", permanent: true }),
    });
    https.setAttribute("routing.http.response.strict_transport_security.header_value", "max-age=31536000; includeSubDomains");
    alb.addRedirect({ sourceProtocol: elbv2.ApplicationProtocol.HTTP, sourcePort: 80, targetProtocol: elbv2.ApplicationProtocol.HTTPS, targetPort: 443 });

    // DNS: si ya existen registros A/AAAA de www o del raíz en la zona, hay que borrarlos antes (ver docs/DESPLIEGUE_AWS.md).
    const alias = route53.RecordTarget.fromAlias(new targets.LoadBalancerTarget(alb));
    new route53.ARecord(this, "RegistroWww", { zone, recordName: s.appHost, target: alias });
    new route53.ARecord(this, "RegistroRaiz", { zone, recordName: s.domain, target: alias });

    // WAF: reglas administradas de AWS + límite por IP generoso (la app tiene sus propios límites por persona).
    if (s.enableWaf) {
      const vis = (name: string) => ({ sampledRequestsEnabled: true, cloudWatchMetricsEnabled: true, metricName: name });
      const acl = new wafv2.CfnWebACL(this, "Waf", {
        scope: "REGIONAL", defaultAction: { allow: {} }, visibilityConfig: vis("ahu-waf"),
        rules: [
          { name: "ReglasComunes", priority: 1, overrideAction: { none: {} }, visibilityConfig: vis("ahu-comunes"),
            statement: { managedRuleGroupStatement: { vendorName: "AWS", name: "AWSManagedRulesCommonRuleSet",
              ruleActionOverrides: [{ name: "SizeRestrictions_BODY", actionToUse: { count: {} } }] } } },
          { name: "EntradasMalas", priority: 2, overrideAction: { none: {} }, visibilityConfig: vis("ahu-entradas-malas"),
            statement: { managedRuleGroupStatement: { vendorName: "AWS", name: "AWSManagedRulesKnownBadInputsRuleSet" } } },
          { name: "LimitePorIp", priority: 3, action: { block: {} }, visibilityConfig: vis("ahu-limite-ip"),
            statement: { rateBasedStatement: { limit: 3000, aggregateKeyType: "IP", evaluationWindowSec: 300 } } },
        ],
      });
      new wafv2.CfnWebACLAssociation(this, "WafAsociado", { resourceArn: alb.loadBalancerArn, webAclArn: acl.attrArn });
    }

    // Métricas desde los registros de la app (JSON con `event`).
    const filterFor = (id: string, event: string, metricName: string) => {
      new logs.MetricFilter(this, id, { logGroup, metricNamespace: "Ahu", metricName, metricValue: "1", defaultValue: 0, filterPattern: logs.FilterPattern.stringValue("$.event", "=", event) });
      return new cw.Metric({ namespace: "Ahu", metricName, statistic: "Sum", period: Duration.minutes(5) });
    };
    const mailFailed = filterFor("FiltroCorreo", "mail_send_failed", "MailSendFailed");
    const unhandled = filterFor("FiltroErrores", "unhandled_error", "UnhandledError");
    const coachFailed = filterFor("FiltroCoach", "coach_llm_failed", "CoachLlmFailed");

    const action = new cwActions.SnsAction(d.alerts);
    const alarm = (id: string, description: string, metric: cw.IMetric, threshold: number, op: cw.ComparisonOperator, periods = 1, missing = cw.TreatMissingData.NOT_BREACHING) => {
      const a = new cw.Alarm(this, id, { alarmName: `ahu-${id}`, alarmDescription: description, metric, threshold, comparisonOperator: op, evaluationPeriods: periods, datapointsToAlarm: periods, treatMissingData: missing });
      a.addAlarmAction(action); a.addOkAction(action);
    };
    const GTE = cw.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD; const LT = cw.ComparisonOperator.LESS_THAN_THRESHOLD;
    alarm("correo-falla", "El correo de acceso no se está enviando: la gente no puede entrar", mailFailed, 1, GTE);
    alarm("errores-app", "La app registra errores no controlados", unhandled, 3, GTE);
    alarm("coach-falla", "El coach no responde (el resto de la app sigue)", coachFailed, 5, GTE);
    alarm("sin-tareas-sanas", "No hay ninguna instancia sana detrás del balanceador: la app está caída", tg.metrics.healthyHostCount({ statistic: "Minimum", period: Duration.minutes(1) }), 1, LT, 2, cw.TreatMissingData.BREACHING);
    alarm("5xx-balanceador", "Respuestas de error 5xx del balanceador o de la app", alb.metrics.httpCodeElb(elbv2.HttpCodeElb.ELB_5XX_COUNT, { period: Duration.minutes(5) }), 5, GTE);
    alarm("5xx-app", "La app responde con errores 5xx", tg.metrics.httpCodeTarget(elbv2.HttpCodeTarget.TARGET_5XX_COUNT, { period: Duration.minutes(5) }), 5, GTE);
    alarm("cpu-app", "CPU alta sostenida en la app", service.metricCpuUtilization({ period: Duration.minutes(5) }), 85, GTE, 3);
    alarm("memoria-app", "Memoria alta sostenida en la app", service.metricMemoryUtilization({ period: Duration.minutes(5) }), 85, GTE, 3);
    alarm("cpu-base", "CPU alta sostenida en la base de datos", d.db.metricCPUUtilization({ period: Duration.minutes(5) }), 80, GTE, 3);
    alarm("espacio-base", "Queda poco espacio en la base de datos (< 5 GB)", d.db.metricFreeStorageSpace({ period: Duration.minutes(5) }), 5 * 1024 ** 3, LT);
    alarm("conexiones-base", "Muchas conexiones abiertas a la base de datos", d.db.metricDatabaseConnections({ period: Duration.minutes(5) }), 60, GTE, 2);
  }
}
