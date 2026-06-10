import axios, { type AxiosInstance, type AxiosError } from 'axios';
import axiosRetry from 'axios-retry';
import { logger } from './logger';
import { DutchieProduct } from '../models/dutchieProduct';
import type { AppConfig } from '../models/types';

function createClient(config: AppConfig): AxiosInstance {
  const http = axios.create({
    baseURL: config.dutchie.baseUrl,
    headers: {
      Authorization: `Basic ${config.dutchie.apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    timeout: 30_000,
  });

  axiosRetry(http, {
    retries: 4,
    retryDelay: (retryCount, error) => {
      const retryAfter = (error as AxiosError).response?.headers?.['retry-after'];
      if (retryAfter) {
        const ms = parseInt(String(retryAfter), 10) * 1000;
        logger.warn('Rate limited by Dutchie – honouring Retry-After', { retryAfterMs: ms });
        return ms;
      }
      return axiosRetry.exponentialDelay(retryCount);
    },
    retryCondition: (error) =>
      axiosRetry.isNetworkOrIdempotentRequestError(error) ||
      (error as AxiosError).response?.status === 429 ||
      ((error as AxiosError).response?.status !== undefined &&
        (error as AxiosError).response!.status >= 500),
    onRetry: (retryCount, error) => {
      logger.warn('Retrying Dutchie API request', {
        attempt: retryCount,
        status: (error as AxiosError).response?.status,
        message: error.message,
      });
    },
  });

  return http;
}

export async function fetchAllInventory(config: AppConfig): Promise<DutchieProduct[]> {
  logger.debug('Fetching inventory from Dutchie API...');
  const http = createClient(config);

  try {
    const response = await http.get<DutchieProduct[]>('/reporting/inventory', {
      params: { pageSize: 10_000, isActive: true, includeRoomQuantities: true },
    });
    const items = Array.isArray(response.data) ? response.data : [];
    logger.debug('Dutchie inventory fetched', { count: items.length });
    return items;
  } catch (err) {
    const error = err as AxiosError;
    logger.error('Failed to fetch Dutchie inventory', {
      status: error.response?.status,
      message: error.message,
    });
    throw err;
  }
}
