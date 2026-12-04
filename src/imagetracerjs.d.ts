// Déclaration minimale d’imagetracerjs (domaine public), seule fonction utilisée.
declare module "imagetracerjs" {
  const ImageTracer: {
    imagedataToTracedata(image: { width: number; height: number; data: Uint8ClampedArray }, options: Record<string, unknown>): unknown;
  };
  export default ImageTracer;
}
