// Módulos de Node que la API importa pero que la vista previa nunca ejecuta (archivos, rutas, Postgres por red, SDK de AWS).
export const existsSync = () => false;
export const readFileSync = () => "";
export const readdirSync = () => [] as string[];
export const dirname = (p: string) => p;
export const join = (...p: string[]) => p.join("/");
export const fileURLToPath = (u: string) => u;
export class BedrockRuntimeClient { send(): never { throw new Error("Bedrock no está disponible en la vista previa"); } }
export class ConverseCommand { constructor(public input: unknown) {} }
export class SESv2Client {}
export class SendEmailCommand { constructor(public input: unknown) {} }
export default {};
