import { Duration, RemovalPolicy, Stack, type StackProps } from "aws-cdk-lib";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as ecr from "aws-cdk-lib/aws-ecr";
import * as iam from "aws-cdk-lib/aws-iam";
import * as logs from "aws-cdk-lib/aws-logs";
import * as rds from "aws-cdk-lib/aws-rds";
import * as route53 from "aws-cdk-lib/aws-route53";
import * as secrets from "aws-cdk-lib/aws-secretsmanager";
import * as ses from "aws-cdk-lib/aws-ses";
import * as sns from "aws-cdk-lib/aws-sns";
import * as subs from "aws-cdk-lib/aws-sns-subscriptions";
import type { Construct } from "constructs";
import type { Settings } from "./settings";

/**
 * Lo que debe sobrevivir a un redespliegue de la app: red, base de datos, repositorio de imágenes, secretos,
 * correo (SES) y el aviso por correo al responsable. Se despliega ANTES que la app (`AhuApp`).
 */
export class AhuData extends Stack {
  readonly vpc: ec2.Vpc;
  readonly albSg: ec2.SecurityGroup; readonly appSg: ec2.SecurityGroup; readonly dbSg: ec2.SecurityGroup;
  readonly db: rds.DatabaseInstance;
  readonly repo: ecr.Repository;
  readonly adminKey: secrets.Secret;
  readonly alerts: sns.Topic;
  readonly zone: route53.IPublicHostedZone;
  readonly sesConfigSetName = "ahu-correo";
  readonly sesIdentityArn: string;

  constructor(scope: Construct, id: string, props: StackProps & { settings: Settings }) {
    super(scope, id, props);
    const s = props.settings;

    this.zone = route53.PublicHostedZone.fromPublicHostedZoneAttributes(this, "Zone", { hostedZoneId: s.hostedZoneId, zoneName: s.domain });

    // Red: sin NAT (ahorra ~USD 32/mes). Las tareas viven en subredes públicas pero solo el balanceador puede llegar a ellas;
    // la base está en subredes aisladas, sin ruta a internet.
    this.vpc = new ec2.Vpc(this, "Vpc", {
      maxAzs: 2, natGateways: 0,
      subnetConfiguration: [
        { name: "publica", subnetType: ec2.SubnetType.PUBLIC, cidrMask: 24 },
        { name: "datos", subnetType: ec2.SubnetType.PRIVATE_ISOLATED, cidrMask: 24 },
      ],
    });
    this.albSg = new ec2.SecurityGroup(this, "AlbSg", { vpc: this.vpc, description: "Balanceador: 80 (redirige) y 443" });
    this.albSg.addIngressRule(ec2.Peer.anyIpv4(), ec2.Port.tcp(443), "HTTPS");
    this.albSg.addIngressRule(ec2.Peer.anyIpv4(), ec2.Port.tcp(80), "HTTP (redirige a HTTPS)");
    this.appSg = new ec2.SecurityGroup(this, "AppSg", { vpc: this.vpc, description: "Tareas de la app (solo el balanceador entra)" });
    this.dbSg = new ec2.SecurityGroup(this, "DbSg", { vpc: this.vpc, description: "Base de datos (solo la app entra)", allowAllOutbound: false });
    this.dbSg.addIngressRule(this.appSg, ec2.Port.tcp(5432), "Postgres desde la app");

    // Base de datos: Postgres 16, cifrada, copias automáticas de 7 días (restauración a un punto en el tiempo) y protegida contra borrado.
    this.db = new rds.DatabaseInstance(this, "Db", {
      engine: rds.DatabaseInstanceEngine.postgres({ version: rds.PostgresEngineVersion.VER_16 }),
      instanceType: ec2.InstanceType.of(ec2.InstanceClass.T4G, ec2.InstanceSize.MICRO),
      vpc: this.vpc, vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_ISOLATED }, securityGroups: [this.dbSg], publiclyAccessible: false,
      credentials: rds.Credentials.fromGeneratedSecret("ahu", { secretName: "ahu/db" }), databaseName: "ahu",
      allocatedStorage: 20, maxAllocatedStorage: 100, storageEncrypted: true, multiAz: s.multiAz,
      backupRetention: Duration.days(7), deleteAutomatedBackups: false, deletionProtection: true, removalPolicy: RemovalPolicy.SNAPSHOT,
      preferredBackupWindow: "06:00-07:00", preferredMaintenanceWindow: "sun:07:30-sun:08:30", // UTC: de madrugada en Ecuador
      autoMinorVersionUpgrade: true, cloudwatchLogsExports: ["postgresql"], cloudwatchLogsRetention: logs.RetentionDays.THREE_MONTHS,
    });

    this.repo = new ecr.Repository(this, "Repo", {
      repositoryName: "ahu", imageScanOnPush: true, imageTagMutability: ecr.TagMutability.IMMUTABLE, removalPolicy: RemovalPolicy.RETAIN,
      lifecycleRules: [{ maxImageCount: 20, description: "Conserva las 20 imágenes más recientes" }],
    });

    // Clave del panel /admin: la genera AWS; el responsable la lee en la consola (Secrets Manager → ahu/admin-key).
    this.adminKey = new secrets.Secret(this, "AdminKey", {
      secretName: "ahu/admin-key", description: "Clave del panel /admin de Ahú",
      generateSecretString: { passwordLength: 40, excludePunctuation: true },
    });

    // Avisos: alarmas y rebotes/quejas del correo llegan a este correo (hay que confirmar la suscripción con un clic).
    this.alerts = new sns.Topic(this, "Alerts", { displayName: "Ahú: avisos" });
    this.alerts.addSubscription(new subs.EmailSubscription(s.alertEmail));
    this.alerts.addToResourcePolicy(new iam.PolicyStatement({
      principals: [new iam.ServicePrincipal("ses.amazonaws.com")], actions: ["sns:Publish"], resources: [this.alerts.topicArn],
      conditions: { StringEquals: { "AWS:SourceAccount": this.account } },
    }));

    // Correo de acceso: identidad del dominio con DKIM en Route 53 y conjunto de configuración (rebotes/quejas → SNS).
    const configSet = new ses.ConfigurationSet(this, "SesConfig", { configurationSetName: this.sesConfigSetName, reputationMetrics: true });
    configSet.addEventDestination("Rebotes", {
      destination: ses.EventDestination.snsTopic(this.alerts),
      events: [ses.EmailSendingEvent.BOUNCE, ses.EmailSendingEvent.COMPLAINT, ses.EmailSendingEvent.REJECT],
    });
    new ses.EmailIdentity(this, "SesIdentity", { identity: ses.Identity.publicHostedZone(this.zone), configurationSet: configSet });
    this.sesIdentityArn = `arn:aws:ses:${this.region}:${this.account}:identity/${s.domain}`;
  }
}
