import { promises as fs } from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import type {
  DarkPlatform,
  DarkScenePrompt,
  DarkVideoProject,
  SiteItem,
  WorkerJob,
} from "./schemas";

export interface StoreData {
  videos: DarkVideoProject[];
  jobs: WorkerJob[];
  siteItems: SiteItem[];
}

const DATA_FILE = path.join(process.cwd(), "data", "mainsitecraft.json");

const INITIAL_STORE: StoreData = {
  videos: [
    {
      id: "vid-001",
      title: "3 Hábitos Silenciosos de Pessoas Altamente Disciplinadas",
      niche: "Psicologia & Estoicismo",
      platform: "youtube_shorts",
      status: "prompts_ready",
      hook: "Ninguém te conta isso, mas a disciplina real começa nos primeiros 12 minutos do dia.",
      script:
        "Cena 1: Silêncio antes das notificações.\nCena 2: Foco em uma única tarefa difícil.\nCena 3: Encerramento com CTA para salvar o vídeo.",
      musicPrompt:
        "Dark ambient cinematic synth, slow deep bass pulse, 85 BPM, mysterious stoic atmosphere, no vocals, clean mastering",
      scenes: [
        {
          id: "sc-001-1",
          sceneNumber: 1,
          durationSec: 5,
          visualPromptForFlow:
            "Cinematic dark moody bedroom at 5am, silhouette of a person looking out rainy window, volumetric cold blue light, 9:16 vertical, 4k photorealistic",
          cameraNote: "Slow push-in, 35mm lens",
          assetUploaded: true,
          assetName: "flow_cena_01.mp4",
        },
        {
          id: "sc-001-2",
          sceneNumber: 2,
          durationSec: 6,
          visualPromptForFlow:
            "Minimalist dark desk with single warm lamp, open notebook and black coffee steaming, dramatic chiaroscuro shadows, 9:16 vertical, 4k",
          cameraNote: "Top-down orbit",
          assetUploaded: false,
        },
        {
          id: "sc-001-3",
          sceneNumber: 3,
          durationSec: 5,
          visualPromptForFlow:
            "Lone figure walking through misty neon-lit empty street at dawn, determined posture, cinematic color grading teal and amber, 9:16 vertical",
          cameraNote: "Low angle tracking shot",
          assetUploaded: false,
        },
      ],
      updatedAt: new Date().toISOString(),
    },
    {
      id: "vid-002",
      title: "O Paradoxo da Biblioteca de Alexandria",
      niche: "Mistérios Históricos",
      platform: "reels",
      status: "worker_queued",
      hook: "E se a maior perda da humanidade não tivesse sido um único incêndio?",
      script:
        "Cena 1: Pergaminhos antigos iluminados por tochas.\nCena 2: Navios chegando ao porto de Alexandria.\nCena 3: Ruínas sob tempestade de areia.",
      musicPrompt:
        "Epic ancient orchestral cello and subtle duduk, tense atmospheric mystery, 92 BPM, no vocals",
      scenes: [
        {
          id: "sc-002-1",
          sceneNumber: 1,
          durationSec: 6,
          visualPromptForFlow:
            "Vast ancient Library of Alexandria interior, towering wooden shelves filled with papyrus scrolls, flickering torchlight, dust motes, 9:16 vertical, 4k",
          cameraNote: "Slow crane up",
          assetUploaded: true,
          assetName: "alexandria_01.mp4",
        },
      ],
      workerJobId: "job-001",
      updatedAt: new Date().toISOString(),
    },
  ],
  jobs: [
    {
      id: "job-001",
      videoId: "vid-002",
      videoTitle: "O Paradoxo da Biblioteca de Alexandria",
      taskType: "assemble_ffmpeg",
      status: "pending",
      log: "Aguardando worker do PC de casa puxar a fila.",
      updatedAt: new Date().toISOString(),
    },
  ],
  siteItems: [],
};

let memoryFallback: StoreData | null = null;
let pgPool: Pool | null = null;
let pgInitialized = false;

function getPool(): Pool | null {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  if (!pgPool) {
    pgPool = new Pool({
      connectionString: url,
      ssl: url.includes("localhost") ? false : { rejectUnauthorized: false },
      max: 3,
    });
  }
  return pgPool;
}

export function getStorageMode(): "postgres" | "local" {
  return process.env.DATABASE_URL?.trim() ? "postgres" : "local";
}

async function ensurePgTable(pool: Pool): Promise<void> {
  if (pgInitialized) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS msc_state (
      id TEXT PRIMARY KEY,
      payload JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  pgInitialized = true;
}

export async function readStore(): Promise<StoreData> {
  const pool = getPool();
  if (pool) {
    try {
      await ensurePgTable(pool);
      const res = await pool.query<{ payload: StoreData }>(
        "SELECT payload FROM msc_state WHERE id = 'main'"
      );
      if (res.rows[0]?.payload) {
        return {
          ...res.rows[0].payload,
          siteItems: res.rows[0].payload.siteItems ?? [],
        };
      }
      await writeStore(INITIAL_STORE);
      return structuredClone(INITIAL_STORE);
    } catch {
      // Fall through to file/memory if Postgres is temporarily unreachable
    }
  }

  if (memoryFallback) {
    return memoryFallback;
  }
  try {
    const raw = await fs.readFile(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      videos: parsed.videos ?? INITIAL_STORE.videos,
      jobs: parsed.jobs ?? INITIAL_STORE.jobs,
      siteItems: parsed.siteItems ?? [],
    };
  } catch {
    await writeStore(INITIAL_STORE);
    return structuredClone(INITIAL_STORE);
  }
}

export async function writeStore(data: StoreData): Promise<void> {
  memoryFallback = data;

  const pool = getPool();
  if (pool) {
    try {
      await ensurePgTable(pool);
      await pool.query(
        `INSERT INTO msc_state (id, payload, updated_at)
         VALUES ('main', $1::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [JSON.stringify(data)]
      );
      return;
    } catch {
      // Fall back to file/memory
    }
  }

  try {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch {
    // Read-only serverless filesystem fallback
  }
}

export function buildGeneratedDarkAssets(
  title: string,
  niche: string,
  platform: DarkPlatform
): {
  hook: string;
  script: string;
  musicPrompt: string;
  scenes: DarkScenePrompt[];
} {
  const aspect = platform === "youtube_long" ? "16:9 widescreen" : "9:16 vertical";
  const baseId = Date.now().toString(36);

  return {
    hook: `Pouca gente percebe isso sobre "${title}", mas esse detalhe muda tudo em ${niche}.`,
    script: [
      `[00-05s HOOK] Abertura direta quebrando expectativa sobre ${title}.`,
      `[05-20s DESENVOLVIMENTO] Explicação visual em ritmo rápido conectando ${niche} com um fato marcante.`,
      `[20-35s VIRADA + CTA] Conclusão memorável + chamada curta para seguir e comentar.`,
    ].join("\n"),
    musicPrompt: `Dark cinematic ${niche.toLowerCase()} soundtrack, deep sub-bass, atmospheric tension, 88 BPM, instrumental only, clean mix`,
    scenes: [
      {
        id: `sc-${baseId}-1`,
        sceneNumber: 1,
        durationSec: 5,
        visualPromptForFlow: `Dramatic dark cinematic opening scene representing "${title}", moody rim lighting, mist, hyper-detailed, ${aspect}, 4k`,
        cameraNote: "Slow push-in, shallow depth of field",
        assetUploaded: false,
      },
      {
        id: `sc-${baseId}-2`,
        sceneNumber: 2,
        durationSec: 6,
        visualPromptForFlow: `Atmospheric visual metaphor for ${niche}, high-contrast shadows, volumetric light beams, dark teal and gold palette, ${aspect}, 4k`,
        cameraNote: "Smooth lateral tracking",
        assetUploaded: false,
      },
      {
        id: `sc-${baseId}-3`,
        sceneNumber: 3,
        durationSec: 5,
        visualPromptForFlow: `Epic closing shot, lone silhouette facing horizon under dramatic night sky, film grain, ${aspect}, 4k`,
        cameraNote: "Slow pull-back reveal",
        assetUploaded: false,
      },
    ],
  };
}
