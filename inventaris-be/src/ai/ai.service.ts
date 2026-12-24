import {
  BadGatewayException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AiService {
  constructor(private readonly config: ConfigService) {}

  async ask(prompt: string) {
    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    const baseUrl = this.config.get<string>(
      'GEMINI_BASE_URL',
      'https://generativelanguage.googleapis.com/v1beta/interactions',
    );
    const model = this.config.get<string>('GEMINI_MODEL', 'gemini-3.8-flash');

    if (!apiKey) {
      throw new ServiceUnavailableException(
        'GEMINI_API_KEY belum dikonfigurasi',
      );
    }

    let response: Response | undefined;
    try {
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        response = await fetch(baseUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({ model, input: prompt }),
          signal: AbortSignal.timeout(30_000),
        });
        if (![429, 503].includes(response.status) || attempt === 3) break;
        await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'TimeoutError') {
        throw new BadGatewayException('Gemini timeout setelah 30 detik');
      }
      throw new BadGatewayException('Tidak bisa terhubung ke Gemini');
    }

    if (!response || !response.ok) {
      const status = response?.status ?? 502;
      const detail = response ? (await response.text()).slice(0, 300) : 'no response';
      if (status === 429 || status === 503) {
        throw new ServiceUnavailableException(`Gemini sedang sibuk (${status}): ${detail}`);
      }
      throw new BadGatewayException(`Gemini error ${status}: ${detail}`);
    }

    const data = (await response.json()) as {
      output_text?: string;
      outputs?: Array<{ text?: string }>;
      steps?: Array<{
        type?: string;
        content?: Array<{ type?: string; text?: string }>;
      }>;
    };
    const answer = (
      data.output_text ??
      data.outputs?.map((output) => output.text ?? '').join('') ??
      data.steps
        ?.filter((step) => step.type === 'model_output')
        .flatMap((step) => step.content ?? [])
        .filter((content) => content.type === 'text')
        .map((content) => content.text ?? '')
        .join('')
    )?.trim();

    if (!answer) throw new BadGatewayException('Respons Gemini tidak valid');
    return { answer };
  }
}
