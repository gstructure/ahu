import { Stack, type StackProps } from "aws-cdk-lib";
import * as iam from "aws-cdk-lib/aws-iam";
import type { Construct } from "constructs";
import type { Settings } from "./settings";

/**
 * Permite que GitHub Actions despliegue SIN llaves guardadas: GitHub presenta un token temporal (OIDC) y AWS lo acepta solo para
 * este repositorio y solo desde el entorno «produccion» de GitHub (que se configura con aprobación manual).
 * Se despliega UNA vez a mano (ver docs/DESPLIEGUE_AWS.md).
 */
export class AhuGithub extends Stack {
  constructor(scope: Construct, id: string, props: StackProps & { settings: Settings }) {
    super(scope, id, props);
    const s = props.settings;
    const providerArn = s.githubOidcArn ?? new iam.OpenIdConnectProvider(this, "GithubOidc", { url: "https://token.actions.githubusercontent.com", clientIds: ["sts.amazonaws.com"] }).openIdConnectProviderArn;
    const role = new iam.Role(this, "DeployRole", {
      roleName: "ahu-github-deploy", description: "Despliegue de Ahú desde GitHub Actions (OIDC, sin llaves)",
      assumedBy: new iam.WebIdentityPrincipal(providerArn, {
        StringEquals: { "token.actions.githubusercontent.com:aud": "sts.amazonaws.com", "token.actions.githubusercontent.com:sub": `repo:${s.githubRepo}:environment:produccion` },
      }),
    });
    // El trabajo real lo hacen los roles que crea `cdk bootstrap`; este rol solo puede asumirlos, publicar la imagen y leer el estado.
    role.addToPolicy(new iam.PolicyStatement({ actions: ["sts:AssumeRole"], resources: [`arn:aws:iam::${this.account}:role/cdk-*`] }));
    role.addToPolicy(new iam.PolicyStatement({ actions: ["ecr:GetAuthorizationToken"], resources: ["*"] }));
    role.addToPolicy(new iam.PolicyStatement({
      actions: ["ecr:BatchCheckLayerAvailability", "ecr:InitiateLayerUpload", "ecr:UploadLayerPart", "ecr:CompleteLayerUpload", "ecr:PutImage", "ecr:BatchGetImage", "ecr:DescribeImages"],
      resources: [`arn:aws:ecr:${this.region}:${this.account}:repository/ahu`],
    }));
    role.addToPolicy(new iam.PolicyStatement({ actions: ["cloudformation:DescribeStacks", "cloudformation:GetTemplate", "cloudformation:ListStacks"], resources: [`arn:aws:cloudformation:${this.region}:${this.account}:stack/Ahu*/*`, `arn:aws:cloudformation:${this.region}:${this.account}:stack/CDKToolkit/*`] }));
    role.addToPolicy(new iam.PolicyStatement({ actions: ["ssm:GetParameter"], resources: [`arn:aws:ssm:${this.region}:${this.account}:parameter/cdk-bootstrap/*`] }));
  }
}
