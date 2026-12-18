import { z } from "zod";

export const DarkVideoStatusSchema = z.enum([
  "idea",
  "script",
  "prompts_ready",
  "assets_uploaded",
  "worker_queued",
  "rendering",
  "published",
]);

export type DarkVideoStatus = z.infer<typeof DarkVideoStatusSchema>;

export const DarkPlatformSchema = z.enum([
  "youtube_shorts",
  "reels",
  "tiktok",
  "youtube_long",
]);

export type DarkPlatform = z.infer<typeof DarkPlatformSchema>;

export const DarkScenePromptSchema = z.object({
  id: z.string(),
  sceneNumber: z.number().int().positive(),
  durationSec: z.number().int().positive(),
  visualPromptForFlow: z.string(),
  cameraNote: z.string(),
  assetUploaded: z.boolean().default(false),
  assetName: z.string().optional(),
  assetUrl: z.string().optional(),
});

export type DarkScenePrompt = z.infer<typeof DarkScenePromptSchema>;

export const DarkVideoProjectSchema = z.object({
  id: z.string(),
  title: z.string().min(2),
  niche: z.string().min(2),
  platform: DarkPlatformSchema,
  status: DarkVideoStatusSchema,
  hook: z.string(),
  script: z.string(),
  musicPrompt: z.string(),
  musicAssetName: z.string().optional(),
  musicAssetUrl: z.string().optional(),
  scenes: z.array(DarkScenePromptSchema),
  workerJobId: z.string().optional(),
  outputVideoUrl: z.string().optional(),
  scheduledDate: z.string().optional(),
  updatedAt: z.string(),
});

export type DarkVideoProject = z.infer<typeof DarkVideoProjectSchema>;

export const CreateDarkVideoInputSchema = z.object({
  title: z.string().min(2).max(120),
  niche: z.string().min(2).max(80),
  platform: DarkPlatformSchema.default("youtube_shorts"),
  scheduledDate: z.string().optional(),
});

export const UpdateDarkVideoInputSchema = z.object({
  id: z.string(),
  status: DarkVideoStatusSchema.optional(),
  hook: z.string().optional(),
  script: z.string().optional(),
  musicPrompt: z.string().optional(),
  musicAssetName: z.string().optional(),
  musicAssetUrl: z.string().optional(),
  sceneId: z.string().optional(),
  visualPromptForFlow: z.string().optional(),
  assetUploaded: z.boolean().optional(),
  assetName: z.string().optional(),
  assetUrl: z.string().optional(),
  queueForWorker: z.boolean().optional(),
  taskType: z.enum(["assemble_ffmpeg", "generate_ai_script"]).optional(),
  outputVideoUrl: z.string().optional(),
  scheduledDate: z.string().optional(),
});

export const WorkerJobStatusSchema = z.enum(["pending", "claimed", "done", "failed"]);
export type WorkerJobStatus = z.infer<typeof WorkerJobStatusSchema>;

export const WorkerJobSchema = z.object({
  id: z.string(),
  videoId: z.string(),
  videoTitle: z.string(),
  taskType: z.enum(["assemble_ffmpeg", "generate_ai_script", "add_captions", "publish"]),
  status: WorkerJobStatusSchema,
  workerHost: z.string().optional(),
  log: z.string().optional(),
  updatedAt: z.string(),
});

export type WorkerJob = z.infer<typeof WorkerJobSchema>;

export const WorkerJobActionSchema = z.object({
  jobId: z.string(),
  action: z.enum(["claim", "complete", "fail"]),
  workerHost: z.string().optional(),
  log: z.string().optional(),
  outputVideoUrl: z.string().optional(),
});

export const SiteItemSchema = z.object({
  id: z.string(),
  site: z.enum(["crm", "socialcraft"]),
  title: z.string().min(2).max(140),
  meta: z.string().max(160),
  status: z.string().max(40),
  scheduledDate: z.string().optional(),
  syncedToRemote: z.boolean().default(false),
  createdAt: z.string(),
});

export type SiteItem = z.infer<typeof SiteItemSchema>;

export const CreateSiteItemInputSchema = z.object({
  site: z.enum(["crm", "socialcraft"]),
  title: z.string().min(2).max(140),
  meta: z.string().max(160).default(""),
  status: z.string().max(40).default("novo"),
  scheduledDate: z.string().optional(),
});

export const UpdateSiteItemInputSchema = z.object({
  id: z.string(),
  status: z.string().max(40).optional(),
  scheduledDate: z.string().optional(),
});

export interface AgentStation {
  id: string;
  name: string;
  role: string;
  system: "crm" | "socialcraft" | "dark_channel" | "worker";
  status: "working" | "idle" | "waiting_input" | "offline";
  currentTask: string;
  progress: number;
  lastPing: string;
}

export interface SiteConnectorSummary {
  id: "crm" | "socialcraft";
  name: string;
  repo: string;
  source: "live" | "demo";
  url: string;
  metrics: { label: string; value: string }[];
  recentItems: {
    id?: string;
    title: string;
    meta: string;
    status: string;
    scheduledDate?: string;
  }[];
}
