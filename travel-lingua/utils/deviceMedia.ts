import { useEffect, useState } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

export type DeviceKind =
  | 'ios'
  | 'android'
  | 'mobile-web-ios'
  | 'mobile-web-android'
  | 'desktop-web';

export type ScreenTier = 'phone' | 'tablet' | 'desktop';

export interface DeviceMediaProfile {
  deviceKind: DeviceKind;
  deviceLabel: string;
  screenTier: ScreenTier;
  width: number;
  height: number;
  isTouchDevice: boolean;
  isMobileDevice: boolean;
  isDesktopWeb: boolean;
  hasLiveCamera: boolean;
  hasLiveMicrophone: boolean;
  usesWebcamModal: boolean;
  usesHtmlCaptureInput: boolean;
  cameraButtonLabel: string;
  libraryButtonLabel: string;
  acceptedImageMime: string;
  acceptedImageFormatsLabel: string;
  acceptedAudioMime: string;
  acceptedAudioFormatsLabel: string;
  preferredRecorderMime: string;
  containerMaxWidth: number | '100%';
  tabBarMaxWidth: number | '100%';
}

const AUDIO_MIME_CANDIDATES_APPLE = [
  'audio/mp4',
  'audio/mp4;codecs=mp4a.40.2',
  'audio/aac',
  'audio/wav',
  'audio/webm;codecs=opus',
  'audio/webm',
];

const AUDIO_MIME_CANDIDATES_DEFAULT = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/mp4',
  'audio/wav',
];

export function detectDeviceKind(): DeviceKind {
  if (Platform.OS === 'ios') return 'ios';
  if (Platform.OS === 'android') return 'android';

  if (typeof navigator !== 'undefined') {
    const ua = navigator.userAgent || '';
    const isIPadOS =
      /Macintosh/i.test(ua) &&
      typeof navigator.maxTouchPoints === 'number' &&
      navigator.maxTouchPoints > 1;
    if (/iPhone|iPad|iPod/i.test(ua) || isIPadOS) {
      return 'mobile-web-ios';
    }
    if (/Android/i.test(ua)) {
      return 'mobile-web-android';
    }
  }
  return 'desktop-web';
}

export function isAppleEngine(): boolean {
  const kind = detectDeviceKind();
  if (kind === 'ios' || kind === 'mobile-web-ios') return true;
  if (typeof navigator !== 'undefined') {
    const ua = navigator.userAgent || '';
    return /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|Edg/i.test(ua);
  }
  return false;
}

/**
 * Negotiates the best supported MediaRecorder audio MIME type for the active device/browser.
 */
export function getPreferredAudioMimeType(): string {
  const apple = isAppleEngine();
  if (Platform.OS !== 'web') {
    return Platform.OS === 'ios' ? 'audio/m4a' : 'audio/mp4';
  }

  if (typeof window !== 'undefined' && typeof (window as any).MediaRecorder !== 'undefined') {
    const MR = (window as any).MediaRecorder;
    if (typeof MR.isTypeSupported === 'function') {
      const candidates = apple ? AUDIO_MIME_CANDIDATES_APPLE : AUDIO_MIME_CANDIDATES_DEFAULT;
      for (const candidate of candidates) {
        try {
          if (MR.isTypeSupported(candidate)) {
            return candidate;
          }
        } catch (_e) {
          // ignore unsupported check errors
        }
      }
    }
  }

  return apple ? 'audio/mp4' : 'audio/webm';
}

export function getAcceptedImageMimeString(kind: DeviceKind): {
  accept: string;
  label: string;
} {
  switch (kind) {
    case 'ios':
    case 'mobile-web-ios':
      return {
        accept: 'image/heic,image/heif,image/jpeg,image/png,image/webp',
        label: 'HEIC, JPG, PNG, WebP',
      };
    case 'android':
    case 'mobile-web-android':
      return {
        accept: 'image/jpeg,image/png,image/webp,image/heic',
        label: 'JPG, PNG, WebP',
      };
    case 'desktop-web':
    default:
      return {
        accept: 'image/png,image/jpeg,image/webp,image/bmp,image/gif',
        label: 'PNG, JPG, WebP, BMP',
      };
  }
}

export function getAcceptedAudioMimeString(kind: DeviceKind): {
  accept: string;
  label: string;
} {
  switch (kind) {
    case 'ios':
    case 'mobile-web-ios':
      return {
        accept: 'audio/mp4,audio/x-m4a,audio/m4a,audio/aac,audio/wav,audio/mpeg',
        label: 'M4A, MP4, WAV, MP3',
      };
    case 'android':
    case 'mobile-web-android':
      return {
        accept: 'audio/webm,audio/ogg,audio/mp4,audio/mpeg,audio/wav,audio/3gpp',
        label: 'WebM, M4A, MP3, WAV',
      };
    case 'desktop-web':
    default:
      return {
        accept: 'audio/wav,audio/mpeg,audio/mp3,audio/webm,audio/ogg,audio/mp4,audio/x-m4a',
        label: 'WAV, MP3, WebM, M4A, OGG',
      };
  }
}

const EXT_TO_IMAGE_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif',
  bmp: 'image/bmp',
  gif: 'image/gif',
};

const MIME_TO_IMAGE_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'image/bmp': 'bmp',
  'image/gif': 'gif',
};

export function inferImageMimeAndFilename(
  uri: string,
  providedMimeType?: string | null,
  providedFileName?: string | null
): { mimeType: string; fileName: string } {
  let mimeType = (providedMimeType || '').toLowerCase().trim();

  if (!mimeType && uri.startsWith('data:image/')) {
    const match = uri.match(/^data:(image\/[a-zA-Z0-9.+-]+);/);
    if (match?.[1]) {
      mimeType = match[1].toLowerCase();
    }
  }

  if (!mimeType) {
    const cleanPath = (providedFileName || uri).split('?')[0].split('#')[0];
    const ext = cleanPath.split('.').pop()?.toLowerCase() || '';
    if (EXT_TO_IMAGE_MIME[ext]) {
      mimeType = EXT_TO_IMAGE_MIME[ext];
    }
  }

  if (!mimeType || !mimeType.startsWith('image/')) {
    mimeType = 'image/jpeg';
  }

  const ext = MIME_TO_IMAGE_EXT[mimeType] || 'jpg';
  const fileName =
    providedFileName && providedFileName.includes('.')
      ? providedFileName
      : `sign_scan.${ext}`;

  return { mimeType, fileName };
}

/**
 * Opens a native browser file/capture picker respecting device-specific `accept` and `capture` attributes.
 */
export function pickWebMediaFile(options: {
  accept: string;
  capture?: 'environment' | 'user';
}): Promise<{ file: File; objectUrl: string } | null> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve(null);
      return;
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = options.accept;
    if (options.capture) {
      input.setAttribute('capture', options.capture);
    }
    input.style.display = 'none';
    document.body.appendChild(input);

    let settled = false;
    const cleanup = () => {
      if (input.parentNode) {
        input.parentNode.removeChild(input);
      }
    };

    input.onchange = () => {
      settled = true;
      const file = input.files?.[0];
      cleanup();
      if (!file) {
        resolve(null);
        return;
      }
      const objectUrl = URL.createObjectURL(file);
      resolve({ file, objectUrl });
    };

    input.oncancel = () => {
      if (!settled) {
        settled = true;
        cleanup();
        resolve(null);
      }
    };

    input.click();
  });
}

export function useDeviceMedia(): DeviceMediaProfile {
  const { width, height } = useWindowDimensions();
  const deviceKind = detectDeviceKind();

  const [hasLiveCamera, setHasLiveCamera] = useState<boolean>(Platform.OS !== 'web' || deviceKind !== 'desktop-web');
  const [hasLiveMicrophone, setHasLiveMicrophone] = useState<boolean>(true);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      setHasLiveCamera(true);
      setHasLiveMicrophone(true);
      return;
    }

    let mounted = true;
    const probeDevices = async () => {
      try {
        const hasSpeechAPI =
          typeof window !== 'undefined' &&
          Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

        if (typeof navigator !== 'undefined' && navigator.mediaDevices?.enumerateDevices) {
          const devices = await navigator.mediaDevices.enumerateDevices();
          if (!mounted) return;
          const videoInputs = devices.filter((d) => d.kind === 'videoinput');
          const audioInputs = devices.filter((d) => d.kind === 'audioinput');
          setHasLiveCamera(videoInputs.length > 0 || Boolean(navigator.mediaDevices?.getUserMedia));
          setHasLiveMicrophone(audioInputs.length > 0 || hasSpeechAPI);
        } else {
          if (!mounted) return;
          const hasGetUserMedia = Boolean(navigator?.mediaDevices?.getUserMedia);
          setHasLiveCamera(hasGetUserMedia);
          setHasLiveMicrophone(hasGetUserMedia || hasSpeechAPI);
        }
      } catch (_e) {
        if (!mounted) return;
        setHasLiveCamera(deviceKind !== 'desktop-web');
      }
    };

    probeDevices();
    return () => {
      mounted = false;
    };
  }, [deviceKind]);

  const screenTier: ScreenTier =
    width < 640 ? 'phone' : width < 1024 ? 'tablet' : 'desktop';

  const isMobileDevice =
    deviceKind === 'ios' ||
    deviceKind === 'android' ||
    deviceKind === 'mobile-web-ios' ||
    deviceKind === 'mobile-web-android';

  const isDesktopWeb = deviceKind === 'desktop-web';
  const isTouchDevice =
    isMobileDevice ||
    (typeof navigator !== 'undefined' && (navigator.maxTouchPoints || 0) > 0);

  const imageAcceptance = getAcceptedImageMimeString(deviceKind);
  const audioAcceptance = getAcceptedAudioMimeString(deviceKind);
  const preferredRecorderMime = getPreferredAudioMimeType();

  const deviceLabel =
    deviceKind === 'ios'
      ? 'iOS Device'
      : deviceKind === 'android'
      ? 'Android Device'
      : deviceKind === 'mobile-web-ios'
      ? 'iOS Browser'
      : deviceKind === 'mobile-web-android'
      ? 'Android Browser'
      : screenTier === 'tablet'
      ? 'Tablet Browser'
      : 'Desktop Browser';

  const cameraButtonLabel = isDesktopWeb
    ? hasLiveCamera
      ? 'Use Webcam'
      : 'Capture Image'
    : 'Take Photo';

  const libraryButtonLabel =
    deviceKind === 'ios' || deviceKind === 'mobile-web-ios'
      ? 'Photo Library'
      : deviceKind === 'android' || deviceKind === 'mobile-web-android'
      ? 'Choose Gallery'
      : 'Upload File';

  const containerMaxWidth: number | '100%' =
    Platform.OS !== 'web' || screenTier === 'phone'
      ? '100%'
      : screenTier === 'tablet'
      ? 720
      : 880;

  const tabBarMaxWidth: number | '100%' =
    Platform.OS !== 'web' || screenTier === 'phone'
      ? '100%'
      : 540;

  return {
    deviceKind,
    deviceLabel,
    screenTier,
    width,
    height,
    isTouchDevice,
    isMobileDevice,
    isDesktopWeb,
    hasLiveCamera,
    hasLiveMicrophone,
    usesWebcamModal: isDesktopWeb && hasLiveCamera,
    usesHtmlCaptureInput:
      deviceKind === 'mobile-web-ios' || deviceKind === 'mobile-web-android',
    cameraButtonLabel,
    libraryButtonLabel,
    acceptedImageMime: imageAcceptance.accept,
    acceptedImageFormatsLabel: imageAcceptance.label,
    acceptedAudioMime: audioAcceptance.accept,
    acceptedAudioFormatsLabel: audioAcceptance.label,
    preferredRecorderMime,
    containerMaxWidth,
    tabBarMaxWidth,
  };
}
