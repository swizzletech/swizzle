import { StringDecoder } from "node:string_decoder";
import { z } from "zod";
import { BoundedOutput } from "./bounded-output.js";
import { DockerDeadlineError, type DockerScope } from "./docker-cli.js";

const descriptor = z.object({ digest: z.string().regex(/^sha256:[a-f0-9]{64}$/u) });
const metadata = z.union([
  z.object({
    rootfs: z.object({ diff_ids: z.array(z.string()) }),
    history: z.array(z.object({ empty_layer: z.boolean().default(false) })),
  }),
  z.object({ config: descriptor }),
  z.object({ manifests: z.array(descriptor) }),
]);
type Metadata = z.infer<typeof metadata>;

type ImageHistoryRead =
  | { readonly state: "read"; readonly histories: ReadonlyMap<string, readonly boolean[]> }
  | { readonly state: "unreadable" };

export async function readImageLayerHistory(
  images: readonly { readonly id: string; readonly layers: readonly string[] }[],
  owner: DockerScope,
): Promise<ImageHistoryRead> {
  const { Parser } = await import("tar");
  const records = new Map<string, Metadata>();
  const histories = new Map<string, readonly boolean[]>();
  let unreadable = false;
  const parser = new Parser({ strict: true });
  let current: {
    readonly digest: string;
    readonly body: BoundedOutput;
    readonly decoder: StringDecoder;
  } | null = null;
  const drain = () => {
    while (true) {
      let event: ReturnType<typeof parser.next>;
      try {
        event = parser.next();
      } catch {
        unreadable = true;
        return;
      }
      if (event === undefined || event.type === "end") return;
      if (event.type === "entry") {
        const digest = /^(?:blobs\/sha256\/)?([a-f0-9]{64})(?:\.json)?$/u.exec(
          event.entry.path,
        )?.[1];
        if (digest === undefined || event.entry.size > 1_048_576) {
          event.entry.ignore = true;
          current = null;
        } else {
          current = {
            digest,
            body: new BoundedOutput(1_048_576),
            decoder: new StringDecoder("utf8"),
          };
        }
      } else if (event.type === "body") {
        if (current !== null) current.body.append(current.decoder.write(event.data));
      } else if (event.type === "entryEnd") {
        if (current === null) continue;
        const { digest, body, decoder } = current;
        current = null;
        body.append(decoder.end());
        let value: unknown;
        try {
          value = JSON.parse(body.value);
        } catch {
          continue;
        }
        const parsed = metadata.safeParse(value);
        if (!parsed.success) continue;
        records.set(`sha256:${digest}`, parsed.data);
        for (const image of images) {
          if (histories.has(image.id)) continue;
          const history = findHistory(records, image.id, image.layers);
          if (history !== undefined) histories.set(image.id, history);
        }
      }
    }
  };
  try {
    await owner.run(["image", "save", ...images.map((image) => image.id)], {
      deadline: "transfer",
      outputLimitBytes: 4096,
      stdout: {
        kind: "bytes",
        onChunk: (chunk) => {
          parser.push(chunk);
          drain();
          if (unreadable || histories.size === images.length) return "stop";
          return undefined;
        },
      },
    });
    if (!unreadable && histories.size !== images.length) {
      parser.end();
      drain();
    }
  } catch (error) {
    if (owner.signal.aborted) throw error;
    if (!(error instanceof DockerDeadlineError && error.kind === "transfer")) throw error;
    unreadable = true;
  }
  owner.signal.throwIfAborted();
  return unreadable ? { state: "unreadable" } : { state: "read", histories };
}

function findHistory(
  records: ReadonlyMap<string, Metadata>,
  digest: string,
  layers: readonly string[],
): readonly boolean[] | undefined {
  const record = records.get(digest);
  if (record === undefined) return undefined;
  if ("history" in record) {
    return record.rootfs.diff_ids.length === layers.length &&
      record.rootfs.diff_ids.every((id, index) => id === layers[index])
      ? record.history.map((entry) => !entry.empty_layer)
      : undefined;
  }
  if ("config" in record) return findHistory(records, record.config.digest, layers);
  for (const manifest of record.manifests) {
    const history = findHistory(records, manifest.digest, layers);
    if (history !== undefined) return history;
  }
  return undefined;
}
