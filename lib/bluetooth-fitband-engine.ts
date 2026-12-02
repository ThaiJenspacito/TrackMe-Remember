import {
  classifyBloodPressure,
  classifyHeartRate,
  classifySleep,
  classifySpO2,
  deriveChronobiologyHint,
  type HealthVitalsSnapshot,
} from './health-import-engine';

export const BLE_SERVICES = {
  HEART_RATE: 'heart_rate', // 0x180D
  BATTERY: 'battery_service', // 0x180F
  DEVICE_INFO: 'device_information', // 0x180A
  FITNESS_MACHINE: 'fitness_machine', // 0x1826
  XIAOMI_MIBAND: 0xfee0,
} as const;

export const BLE_CHARACTERISTICS = {
  HEART_RATE_MEASUREMENT: 'heart_rate_measurement', // 0x2A37
  BATTERY_LEVEL: 'battery_level', // 0x2A19
  MANUFACTURER_NAME: 'manufacturer_name_string', // 0x2A29
  MODEL_NUMBER: 'model_number_string', // 0x2A24
} as const;

export const FITBAND_NAME_PREFIXES = [
  'Mi',
  'Xiaomi',
  'Amazfit',
  'Garmin',
  'Polar',
  'Fitbit',
  'WHOOP',
  'Whoop',
  'HUAWEI',
  'HONOR',
  'Suunto',
  'COROS',
  'Wahoo',
  'Galaxy Fit',
  'Band',
] as const;

export interface ParsedHeartRateMeasurement {
  bpm: number;
  sensorContactSupported: boolean;
  sensorContactDetected: boolean;
  energyExpendedKj: number | null;
  rrIntervalsMs: number[];
}

export interface FitbandDeviceInfo {
  id: string;
  name: string;
  manufacturer: string | null;
  model: string | null;
  batteryPercent: number | null;
  connectedAt: string;
}

export interface FitbandLiveReading {
  bpm: number;
  minBpm: number;
  avgBpm: number;
  hrvRmssdMs: number | null;
  sensorContactDetected: boolean;
  sampleCount: number;
  updatedAt: string;
}

export interface SavedFitbandSummary {
  id: string;
  name: string;
  manufacturer: string | null;
  lastBatteryPercent: number | null;
  lastBpm: number | null;
  lastHrvMs: number | null;
  lastSyncedAt: string;
}

// Minimal local Web Bluetooth type definitions so strict TypeScript compiles without extra @types packages
export interface WebBluetoothRemoteGATTCharacteristic extends EventTarget {
  value?: DataView;
  readValue(): Promise<DataView>;
  startNotifications(): Promise<WebBluetoothRemoteGATTCharacteristic>;
  stopNotifications(): Promise<WebBluetoothRemoteGATTCharacteristic>;
}

export interface WebBluetoothRemoteGATTService {
  getCharacteristic(
    characteristic: string | number
  ): Promise<WebBluetoothRemoteGATTCharacteristic>;
}

export interface WebBluetoothRemoteGATTServer {
  connected: boolean;
  connect(): Promise<WebBluetoothRemoteGATTServer>;
  disconnect(): void;
  getPrimaryService(service: string | number): Promise<WebBluetoothRemoteGATTService>;
}

export interface WebBluetoothDevice extends EventTarget {
  id: string;
  name?: string;
  gatt?: WebBluetoothRemoteGATTServer;
}

interface WebBluetoothNavigator {
  bluetooth?: {
    requestDevice(options: {
      filters?: Array<{ services?: Array<string | number>; namePrefix?: string }>;
      acceptAllDevices?: boolean;
      optionalServices?: Array<string | number>;
    }): Promise<WebBluetoothDevice>;
  };
}

export interface ActiveFitbandSession {
  device: WebBluetoothDevice;
  info: FitbandDeviceInfo;
  disconnect: () => Promise<void>;
}

/**
 * Parses a standard Bluetooth SIG Heart Rate Measurement characteristic (UUID 0x2A37).
 */
export function parseHeartRateMeasurement(dataView: DataView): ParsedHeartRateMeasurement | null {
  if (!dataView || dataView.byteLength < 2) return null;

  const flags = dataView.getUint8(0);
  const isUint16 = (flags & 0x01) !== 0;
  const sensorContactSupported = (flags & 0x04) !== 0;
  const sensorContactDetected = (flags & 0x02) !== 0;
  const hasEnergyExpended = (flags & 0x08) !== 0;
  const hasRrIntervals = (flags & 0x10) !== 0;

  let offset = 1;
  let bpm = 0;

  if (isUint16) {
    if (dataView.byteLength < offset + 2) return null;
    bpm = dataView.getUint16(offset, true);
    offset += 2;
  } else {
    bpm = dataView.getUint8(offset);
    offset += 1;
  }

  let energyExpendedKj: number | null = null;
  if (hasEnergyExpended && dataView.byteLength >= offset + 2) {
    energyExpendedKj = dataView.getUint16(offset, true);
    offset += 2;
  }

  const rrIntervalsMs: number[] = [];
  if (hasRrIntervals) {
    while (offset + 1 < dataView.byteLength) {
      const rawRr = dataView.getUint16(offset, true);
      // Bluetooth SIG resolution is 1/1024 seconds
      const ms = Math.round((rawRr / 1024) * 1000);
      if (ms >= 250 && ms <= 2500) {
        rrIntervalsMs.push(ms);
      }
      offset += 2;
    }
  }

  if (bpm < 25 || bpm > 240) return null;

  return {
    bpm,
    sensorContactSupported,
    sensorContactDetected: sensorContactSupported ? sensorContactDetected : true,
    energyExpendedKj,
    rrIntervalsMs,
  };
}

/**
 * Computes HRV RMSSD (ms) from consecutive RR intervals when provided by the Fitband.
 */
export function calculateRmssdHrvMs(rrIntervalsMs: number[]): number | null {
  if (rrIntervalsMs.length < 2) return null;
  let sumSquaredDiffs = 0;
  let validPairs = 0;

  for (let i = 1; i < rrIntervalsMs.length; i += 1) {
    const diff = rrIntervalsMs[i] - rrIntervalsMs[i - 1];
    // Filter obvious motion artifacts (> 300 ms beat-to-beat jump)
    if (Math.abs(diff) <= 300) {
      sumSquaredDiffs += diff * diff;
      validPairs += 1;
    }
  }

  if (validPairs === 0) return null;
  return Math.round(Math.sqrt(sumSquaredDiffs / validPairs));
}

/**
 * Parses standard Bluetooth SIG Battery Level characteristic (UUID 0x2A19).
 */
export function parseBatteryLevel(dataView: DataView): number | null {
  if (!dataView || dataView.byteLength < 1) return null;
  const pct = dataView.getUint8(0);
  if (pct > 100) return null;
  return pct;
}

/**
 * Decodes a UTF-8 characteristic value from Device Information Service (0x180A).
 */
export function decodeUtf8Characteristic(dataView: DataView): string | null {
  if (!dataView || dataView.byteLength === 0) return null;
  try {
    const bytes = new Uint8Array(dataView.buffer, dataView.byteOffset, dataView.byteLength);
    const decoded = new TextDecoder('utf-8').decode(bytes).replace(/\0/g, '').trim();
    return decoded.length > 0 ? decoded : null;
  } catch {
    return null;
  }
}

/**
 * Merges live Bluetooth Fitband measurements into the app's HealthVitalsSnapshot,
 * preserving previously imported blood pressure, sleep, and SpO2 metrics.
 */
export function mergeFitbandReadingIntoVitals(params: {
  existing: HealthVitalsSnapshot | null;
  deviceName: string;
  reading: FitbandLiveReading;
  now?: Date;
}): HealthVitalsSnapshot {
  const now = params.now ?? new Date();
  const restingBpm = Math.min(160, Math.max(35, Math.round(params.reading.minBpm || params.reading.bpm)));
  const avgBpm = Math.min(
    180,
    Math.max(restingBpm, Math.round(params.reading.avgBpm || params.reading.bpm))
  );

  const systolic = params.existing?.bloodPressure.systolic ?? 120;
  const diastolic = params.existing?.bloodPressure.diastolic ?? 78;
  const sleepMinutes = params.existing?.sleep.totalMinutes ?? 440;
  const deepMinutes = params.existing?.sleep.deepMinutes ?? 96;
  const remMinutes = params.existing?.sleep.remMinutes ?? 88;
  const spo2Percent = params.existing?.bloodOxygen.spo2Percent ?? 98;

  const baseHint = deriveChronobiologyHint({
    systolic,
    diastolic,
    sleepMinutes,
    spo2Percent,
    restingBpm,
  });

  const hrvSuffix =
    params.reading.hrvRmssdMs !== null
      ? ` Live-HRV (RMSSD): ${params.reading.hrvRmssdMs} ms.`
      : '';

  return {
    source: 'bluetooth_fitband',
    sourceLabel: `Bluetooth Fitband (${params.deviceName})`,
    importedAt: now.toISOString(),
    bloodPressure: {
      systolic,
      diastolic,
      statusLabel: classifyBloodPressure(systolic, diastolic),
    },
    sleep: {
      totalMinutes: sleepMinutes,
      deepMinutes,
      remMinutes,
      qualityLabel: classifySleep(sleepMinutes),
    },
    bloodOxygen: {
      spo2Percent,
      statusLabel: classifySpO2(spo2Percent),
    },
    heartRate: {
      restingBpm,
      avgBpm,
      statusLabel: classifyHeartRate(restingBpm),
    },
    chronobiologyHint: `${baseHint}${hrvSuffix}`,
  };
}

export function isWebBluetoothSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as unknown as WebBluetoothNavigator;
  return Boolean(nav.bluetooth && typeof nav.bluetooth.requestDevice === 'function');
}

export function formatBluetoothErrorDE(err: unknown): string {
  if (err && typeof err === 'object') {
    const name = 'name' in err ? String((err as { name?: unknown }).name) : '';
    const message = 'message' in err ? String((err as { message?: unknown }).message) : '';
    if (name === 'NotFoundError') {
      return 'Kein Fitband ausgewählt. Stelle sicher, dass dein Band in der Nähe und per Bluetooth sichtbar ist.';
    }
    if (name === 'SecurityError' || message.toLowerCase().includes('secure')) {
      return 'Bluetooth erfordert eine sichere HTTPS-Verbindung und explizite Freigabe im Browser.';
    }
    if (name === 'NotAllowedError') {
      return 'Bluetooth-Zugriff wurde blockiert. Erlaube Bluetooth in den Browser-Einstellungen.';
    }
    if (name === 'NetworkError') {
      return 'Verbindung zum Fitband fehlgeschlagen. Halte das Band nah ans Gerät und versuche es erneut.';
    }
  }
  return 'Bluetooth-Kopplung konnte nicht abgeschlossen werden. Prüfe, ob Bluetooth am Gerät aktiv ist.';
}

/**
 * Initiates real Web Bluetooth BLE GATT pairing with a fitness band, reads Battery &
 * Device Info characteristics when exposed, and subscribes to live Heart Rate notifications.
 */
export async function connectFitbandBluetooth(options: {
  acceptAllDevices?: boolean;
  onHeartRateSample: (sample: ParsedHeartRateMeasurement) => void;
  onDisconnected?: () => void;
}): Promise<ActiveFitbandSession> {
  if (!isWebBluetoothSupported()) {
    throw new Error('WEB_BLUETOOTH_UNSUPPORTED');
  }

  const nav = navigator as unknown as WebBluetoothNavigator;
  const optionalServices: Array<string | number> = [
    BLE_SERVICES.HEART_RATE,
    BLE_SERVICES.BATTERY,
    BLE_SERVICES.DEVICE_INFO,
    BLE_SERVICES.FITNESS_MACHINE,
    BLE_SERVICES.XIAOMI_MIBAND,
  ];

  const requestOptions = options.acceptAllDevices
    ? { acceptAllDevices: true, optionalServices }
    : {
        filters: [
          { services: [BLE_SERVICES.HEART_RATE] },
          ...FITBAND_NAME_PREFIXES.map((namePrefix) => ({ namePrefix })),
        ],
        optionalServices,
      };

  const device = await nav.bluetooth!.requestDevice(requestOptions);
  if (!device.gatt) {
    throw new Error('GATT_UNAVAILABLE');
  }

  const server = await device.gatt.connect();

  let batteryPercent: number | null = null;
  let manufacturer: string | null = null;
  let model: string | null = null;
  let hrChar: WebBluetoothRemoteGATTCharacteristic | null = null;

  // 1. Battery Service (0x180F)
  try {
    const batteryService = await server.getPrimaryService(BLE_SERVICES.BATTERY);
    const batteryChar = await batteryService.getCharacteristic(BLE_CHARACTERISTICS.BATTERY_LEVEL);
    const val = await batteryChar.readValue();
    batteryPercent = parseBatteryLevel(val);
  } catch {
    // Optional on some bands
  }

  // 2. Device Information Service (0x180A)
  try {
    const infoService = await server.getPrimaryService(BLE_SERVICES.DEVICE_INFO);
    try {
      const mfgChar = await infoService.getCharacteristic(BLE_CHARACTERISTICS.MANUFACTURER_NAME);
      manufacturer = decodeUtf8Characteristic(await mfgChar.readValue());
    } catch {
      // Optional
    }
    try {
      const modelChar = await infoService.getCharacteristic(BLE_CHARACTERISTICS.MODEL_NUMBER);
      model = decodeUtf8Characteristic(await modelChar.readValue());
    } catch {
      // Optional
    }
  } catch {
    // Optional on some bands
  }

  // 3. Heart Rate Service (0x180D) live notifications
  const handleHrChange = (event: Event) => {
    const target = event.target as WebBluetoothRemoteGATTCharacteristic | null;
    if (!target?.value) return;
    const parsed = parseHeartRateMeasurement(target.value);
    if (parsed) {
      options.onHeartRateSample(parsed);
    }
  };

  try {
    const hrService = await server.getPrimaryService(BLE_SERVICES.HEART_RATE);
    hrChar = await hrService.getCharacteristic(BLE_CHARACTERISTICS.HEART_RATE_MEASUREMENT);
    hrChar.addEventListener('characteristicvaluechanged', handleHrChange);
    await hrChar.startNotifications();
  } catch {
    // Band paired cleanly even if HRM broadcast is currently disabled on the wearable
  }

  const handleDisconnectEvent = () => {
    options.onDisconnected?.();
  };
  device.addEventListener('gattserverdisconnected', handleDisconnectEvent);

  const info: FitbandDeviceInfo = {
    id: device.id,
    name: device.name?.trim() || 'Bluetooth Fitband',
    manufacturer,
    model,
    batteryPercent,
    connectedAt: new Date().toISOString(),
  };

  const disconnect = async () => {
    try {
      if (hrChar) {
        hrChar.removeEventListener('characteristicvaluechanged', handleHrChange);
        await hrChar.stopNotifications().catch(() => {});
      }
      device.removeEventListener('gattserverdisconnected', handleDisconnectEvent);
      if (device.gatt?.connected) {
        device.gatt.disconnect();
      }
    } catch {
      // Ignore cleanup failures
    }
  };

  return { device, info, disconnect };
}
