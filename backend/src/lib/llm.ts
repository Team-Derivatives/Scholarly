import { Embeddings, type EmbeddingsParams } from "@langchain/core/embeddings";
import type { BaseLanguageModelInput } from "@langchain/core/language_models/base";
import { RunnableLambda } from "@langchain/core/runnables";
import { ChatOpenAI } from "@langchain/openai";
import config from "../config/index.js";

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

const fallbackChatModels = (config.openrouter_fallback_chat_models ?? "")
  .split(",")
  .map((model) => model.trim())
  .filter(Boolean);

// Note: Check config/index.ts spelling (`opernrouter_chat_model`)
export const chatModelName = config.opernrouter_chat_model;

const candidateModels = [chatModelName, ...fallbackChatModels].filter(
  (model, index, list): model is string => Boolean(model) && list.indexOf(model) === index,
);

const createChatClient = (model: string) =>
  new ChatOpenAI({
    model,
    apiKey: config.openrouter_api_key,
    temperature: 0.2,
    maxRetries: 1,
    timeout: 45_000,
    configuration: {
      baseURL: OPENROUTER_BASE_URL,
      defaultHeaders: {
        "HTTP-Referer": config.frontend_url ?? "http://localhost:3000",
        "X-Title": "LMS AI Assistant",
      },
    },
  });

export const openRouterChatModel = createChatClient(chatModelName);

export const chatModel = RunnableLambda.from(
  async (input: BaseLanguageModelInput, options) => {
    let lastError: unknown;

    for (const model of candidateModels) {
      try {
        const client =
          model === chatModelName
            ? openRouterChatModel
            : createChatClient(model);
        return await client.invoke(input, options);
      } catch (error) {
        lastError = error;
        console.warn(
          `Chat model "${model}" failed, trying next fallback:`,
          error instanceof Error ? error.message : error,
        );
      }
    }

    throw lastError instanceof TypeError
      ? new Error(`OpenRouter returned no completion: ${lastError.message}`)
      : lastError ?? new Error("All configured OpenRouter chat models failed");
  },
);

type TOpenRouterEmbeddingResponse = {
  data: { embedding: number[]; index: number }[];
};

class OpenRouterEmbeddings extends Embeddings {
  private readonly model: string;
  private readonly apiKey: string;

  constructor(model: string, apiKey: string, params: EmbeddingsParams = {}) {
    super(params);
    this.model = model;
    this.apiKey = apiKey;
  }

  private async embed(input: string[]): Promise<number[][]> {
    const response = await fetch(`${OPENROUTER_BASE_URL}/embeddings`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        input,
        encoding_format: "float",
      }),
    });

    if (!response.ok) {
      throw new Error(
        `OpenRouter embeddings failed: ${response.status} ${await response.text()}`,
      );
    }

    const result = (await response.json()) as TOpenRouterEmbeddingResponse;

    return result.data
      .sort((a, b) => a.index - b.index)
      .map((item) => item.embedding);
  }

  async embedDocuments(texts: string[]): Promise<number[][]> {
    return this.caller.call(() => this.embed(texts));
  }

  async embedQuery(text: string): Promise<number[]> {
    const [vector] = await this.caller.call(() => this.embed([text]));
    return vector;
  }
}

export const embeddings = new OpenRouterEmbeddings(
  config.openrouter_embedding_model,
  config.openrouter_api_key,
  { maxRetries: 1 },
);