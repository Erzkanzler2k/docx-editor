declare module 'pagedjs' {
  export interface PreviewerResult {
    total: number;
    pages: unknown[];
  }

  export class Previewer {
    preview(
      content: string | Node,
      stylesheets?: Array<string | Record<string, string>>,
      renderTo?: HTMLElement,
    ): Promise<PreviewerResult>;
  }

  export class Polisher {}
  export class Chunker {}
}
