import { App } from "aws-cdk-lib";
import { AhuApp } from "../lib/app-stack";
import { AhuData } from "../lib/data-stack";
import { AhuGithub } from "../lib/github-stack";
import { loadSettings } from "../lib/settings";

const settings = loadSettings(process.env);
const env = { account: process.env.CDK_DEFAULT_ACCOUNT ?? process.env.AHU_AWS_ACCOUNT ?? "111111111111", region: settings.region };
const app = new App();
// Sin credenciales (pruebas y verificación en CI) las zonas de disponibilidad se fijan a mano; en el despliegue real CDK las consulta.
if (settings.azs) app.node.setContext(`availability-zones:account=${env.account}:region=${env.region}`, settings.azs);
const data = new AhuData(app, "AhuData", { env, settings });
new AhuApp(app, "AhuApp", { env, settings, data });
new AhuGithub(app, "AhuGithub", { env, settings });
