/**
 * ocrService.ts — Camera/Image OCR Translation Service
 *
 * Provides real OCR text extraction from camera-captured, webcam-snapped, or device-selected images
 * using the backend Tesseract / Vision ML OCR pipeline with device-aware MIME format handling.
 */

import { getApiBaseUrl } from './apiConfig';
import { inferImageMimeAndFilename } from '../utils/deviceMedia';

export interface OCRResult {
  /** The extracted text from the image */
  extractedText: string;
  /** Automated translation of the extracted text */
  translatedText?: string;
  /** Confidence score 0-100 */
  confidence: number;
  /** Whether this scan required network or worked offline */
  requiresNetwork: boolean;
  /** Human-readable label for the OCR method used */
  method: string;
  /** Detected language of the extracted text (ISO code) */
  detectedLanguage: string;
  /** Bounding region description (for UI highlight overlay) */
  regionDescription: string;
}

export interface OCRImageMeta {
  mimeType?: string | null;
  fileName?: string | null;
  file?: File | Blob | null;
}

export const ocrService = {
  extractTextFromImage: async (
    imageUri: string,
    meta?: OCRImageMeta
  ): Promise<OCRResult> => {
    const baseUrl = getApiBaseUrl();
    const formData = new FormData();
    const inferred = inferImageMimeAndFilename(
      imageUri,
      meta?.mimeType,
      meta?.fileName
    );

    try {
      if (meta?.file) {
        formData.append('file', meta.file, inferred.fileName);
      } else if (
        imageUri.startsWith('data:') ||
        imageUri.startsWith('blob:') ||
        imageUri.startsWith('http')
      ) {
        const resBlob = await fetch(imageUri);
        const rawBlob = await resBlob.blob();
        const resolved = inferImageMimeAndFilename(
          imageUri,
          rawBlob.type || meta?.mimeType,
          meta?.fileName
        );
        const imageBlob = new Blob([rawBlob], { type: resolved.mimeType });
        formData.append('file', imageBlob, resolved.fileName);
      } else {
        formData.append('file', {
          uri: imageUri,
          name: inferred.fileName,
          type: inferred.mimeType,
        } as any);
      }

      const response = await fetch(`${baseUrl}/api/v1/ocr/extract`, {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        const text = (data?.extracted_text || data?.text || '').trim();
        if (text.length > 0) {
          const orientation = data?.info?.orientation || 'horizontal';
          const lineCount = text.split('\n').filter(Boolean).length || 1;
          const engineName = data?.info?.engine || 'Tesseract Vision Engine';
          return {
            extractedText: text,
            translatedText: data?.translated_text || undefined,
            confidence: Math.round(data?.confidence || 92),
            requiresNetwork: true,
            method: engineName,
            detectedLanguage: data?.detected_language || 'ja',
            regionDescription: `Detected ${orientation} signage (${lineCount} line${lineCount === 1 ? '' : 's'})`,
          };
        } else {
          throw new Error(
            'No readable text detected in this image. Please ensure the sign or menu is well-lit and in focus.'
          );
        }
      } else {
        const errJson = await response.json().catch(() => null);
        const errMsg = errJson?.detail || `OCR server error (${response.status})`;
        throw new Error(errMsg);
      }
    } catch (err: any) {
      if (
        err?.message &&
        !err.message.includes('Network request failed') &&
        !err.message.includes('fetch')
      ) {
        throw err;
      }
      throw new Error(
        'Could not connect to OCR server. Please verify backend is running on ' + baseUrl
      );
    }
  },
};
