import { ContainerDocxConverter } from "./converter";
import { NativeDocxConverter } from "./native-converter";
import { DocumentFault } from "./model";
import type { DocxConverter } from "./render";

export function documentConverter(env: Partial<NodeJS.ProcessEnv> = process.env): DocxConverter | undefined {
  const path = env.CONTRATPRO_DOCX_NATIVE_ADMISSION_PATH, sha256 = env.CONTRATPRO_DOCX_NATIVE_ADMISSION_SHA256;
  if (path || sha256) {
    if (!path || !/^[a-f0-9]{64}$/.test(sha256 ?? "") || env.CONTRATPRO_DOCX_IMAGE) throw new DocumentFault("unsupported");
    return new NativeDocxConverter({ path, sha256: sha256! }, env);
  }
  return env.CONTRATPRO_DOCX_IMAGE ? new ContainerDocxConverter(env.CONTRATPRO_DOCX_IMAGE) : undefined;
}
