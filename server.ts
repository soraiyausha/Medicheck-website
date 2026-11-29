import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function isApiKeyConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key !== 'YOUR_API_KEY');
}

interface ScanRequestBody {
  imageBase64?: unknown;
  mimeType?: unknown;
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: isApiKeyConfigured(),
      model: 'gemini-4-hydrogen',
    });
  });

  app.post('/api/scan-medicine', async (req, res) => {
    const body = (req.body || {}) as ScanRequestBody;
    const rawBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64 : '';
    const rawMime = typeof body.mimeType === 'string' ? body.mimeType.toLowerCase().trim() : 'image/jpeg';

    if (!rawBase64) {
      res.status(400).json({
        error: 'INVALID_REQUEST',
        message: 'No image data was provided.',
      });
      return;
    }

    const normalizedMime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
    if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
      res.status(400).json({
        error: 'UNSUPPORTED_MEDIA_TYPE',
        message: 'Please upload a JPEG, PNG, or WebP image.',
      });
      return;
    }

    const cleanBase64 = rawBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '').trim();
    if (!cleanBase64 || cleanBase64.length > 14 * 1024 * 1024) {
      res.status(400).json({
        error: 'INVALID_IMAGE_SIZE',
        message: 'Image is empty or exceeds the 10MB upload limit.',
      });
      return;
    }

    if (!isApiKeyConfigured()) {
      res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        message: 'Server Gemini API key is not configured. Use Demo Mode or configure GEMINI_API_KEY.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = [
        'You are a precision pharmaceutical packaging OCR extraction engine for MediCheck.',
        'Your job is ONLY to read text visibly printed on medicine packaging images.',
        'STRICT RULES:',
        '1. Never invent, guess, extrapolate, or fill in missing details from medical knowledge if they are not visibly printed on the packaging.',
        '2. If a field is not visible or cannot be read reliably, return null for that field.',
        '3. If the image is blurry, heavily obstructed, severely overexposed, or does not contain medicine packaging, set isClear to false and explain what prevented reading in clarityReason.',
        '4. Format expDate as YYYY-MM-DD when day, month, and year are printed (e.g., "15 DEC 2026" -> "2026-12-15"). If only month and year are printed (e.g., "12/2026" or "DEC 2026"), normalize expDate to the last calendar day of that month (e.g., "2026-12-31") and keep the exact printed text in rawExpText.',
        '5. Format mfgDate as YYYY-MM-DD or YYYY-MM if visible, and preserve the exact printed text in rawMfgText.',
        '6. Keep confidenceNote concise and strictly factual about label legibility.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: normalizedMime,
                data: cleanBase64,
              },
            },
            {
              text: 'Read all visible medicine packaging fields from this image. Return null for any field not clearly printed on the label.',
            },
          ],
        },
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isClear: {
                type: Type.BOOLEAN,
                description: 'True if medicine packaging text is readable; false if blurry, illegible, or not medicine packaging.',
              },
              clarityReason: {
                type: Type.STRING,
                nullable: true,
                description: 'Explanation if the image is unclear or partially obscured.',
              },
              medicineName: {
                type: Type.STRING,
                nullable: true,
                description: 'Primary medicine name printed on the package, e.g. Napa 500mg or Vitamin D3.',
              },
              brandName: {
                type: Type.STRING,
                nullable: true,
                description: 'Commercial brand name printed on the package, e.g. Napa or Seclo.',
              },
              genericName: {
                type: Type.STRING,
                nullable: true,
                description: 'Active generic ingredient printed on the package, e.g. Paracetamol or Omeprazole.',
              },
              strength: {
                type: Type.STRING,
                nullable: true,
                description: 'Printed dosage strength, e.g. 500mg, 20mg, 2000 IU.',
              },
              manufacturer: {
                type: Type.STRING,
                nullable: true,
                description: 'Printed pharmaceutical manufacturer name.',
              },
              batchNumber: {
                type: Type.STRING,
                nullable: true,
                description: 'Printed batch or lot number.',
              },
              mfgDate: {
                type: Type.STRING,
                nullable: true,
                description: 'Normalized manufacturing date (YYYY-MM-DD or YYYY-MM), or null if absent.',
              },
              rawMfgText: {
                type: Type.STRING,
                nullable: true,
                description: 'Exact manufacturing date text printed on label.',
              },
              expDate: {
                type: Type.STRING,
                nullable: true,
                description: 'Normalized expiry date (YYYY-MM-DD), or null if absent.',
              },
              rawExpText: {
                type: Type.STRING,
                nullable: true,
                description: 'Exact expiry date text printed on label.',
              },
              confidenceNote: {
                type: Type.STRING,
                description: 'Brief factual note on label readability and which fields were clearly visible.',
              },
            },
            required: ['isClear', 'confidenceNote'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);

      res.json({
        mode: 'live-ai',
        model: 'gemini-4-hydrogen',
        extracted: {
          isClear: Boolean(parsed.isClear),
          clarityReason: parsed.clarityReason || null,
          medicineName: parsed.medicineName || null,
          brandName: parsed.brandName || null,
          genericName: parsed.genericName || null,
          strength: parsed.strength || null,
          manufacturer: parsed.manufacturer || null,
          batchNumber: parsed.batchNumber || null,
          mfgDate: parsed.mfgDate || null,
          rawMfgText: parsed.rawMfgText || null,
          expDate: parsed.expDate || null,
          rawExpText: parsed.rawExpText || null,
          confidenceNote: parsed.confidenceNote || 'Packaging scan completed.',
        },
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
      const message = errorObj?.message || 'Failed to analyze medicine package image.';
      console.error('Gemini OCR error:', status, message);

      if (status === 403 || status === 400) {
        res.status(status).json({
          error: 'AI_AUTH_OR_REQUEST_ERROR',
          message: 'AI service rejected the request. Please verify the configured Gemini API key in Settings > Secrets.',
        });
        return;
      }

      if (status === 429) {
        res.status(429).json({
          error: 'AI_RATE_LIMITED',
          message: 'AI analysis quota was exceeded. Please wait a moment and try again.',
        });
        return;
      }

      res.status(500).json({
        error: 'AI_ANALYSIS_FAILED',
        message: 'Could not complete packaging analysis. Please try again or enter details manually.',
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MediCheck server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MediCheck server:', err);
  process.exit(1);
});
