import Joi from "joi";
import { getSettings } from "@config/settings";

export const regionParamSchema = Joi.object({
  region: Joi.string()
    .trim()
    .lowercase()
    .pattern(/^[a-z0-9-]+$/)
    .required()
    .label("Region"),
});

export const cameraParamsSchema = Joi.object({
  region: Joi.string()
    .trim()
    .lowercase()
    .pattern(/^[a-z0-9-]+$/)
    .required()
    .label("Region"),
  cameraId: Joi.string().trim().min(1).required().label("Camera ID"),
});

export const listCamerasQuerySchema = Joi.object({
  limit: Joi.number().integer().min(1).max(500).default(20).label("Limit"),
  page: Joi.number().integer().min(1).default(1).label("Page"),
  search: Joi.string().trim().allow("").optional().label("Search"),
  agency: Joi.string().trim().allow("").optional().label("Agency"),
  refresh: Joi.boolean()
    .truthy("true", "1")
    .falsy("false", "0")
    .default(false)
    .label("Refresh"),
});

export const nearestCamerasQuerySchema = Joi.object({
  lat: Joi.number().min(-90).max(90).required().label("Latitude"),
  lng: Joi.number().min(-180).max(180).required().label("Longitude"),
  limit: Joi.number().integer().min(1).max(50).default(5).label("Limit"),
  search: Joi.string().trim().allow("").optional().label("Search"),
  refresh: Joi.boolean()
    .truthy("true", "1")
    .falsy("false", "0")
    .default(false)
    .label("Refresh"),
});

export const captureScreenshotQuerySchema = Joi.object({
  format: Joi.string()
    .valid("jpeg", "png", "webp")
    .optional()
    .label("Image format"),
  width: Joi.number().integer().min(160).max(3840).optional().label("Width"),
  output: Joi.string()
    .valid("binary", "base64", "json")
    .default("binary")
    .label("Output mode"),
});

export const captureClipQuerySchema = Joi.object({
  duration: Joi.number()
    .integer()
    .min(1)
    .custom((value, helpers) => {
      const maxSeconds = getSettings().capture.maxClipDurationSeconds;
      if (value > maxSeconds) {
        return helpers.message({
          custom: `Duration (seconds) must be less than or equal to ${maxSeconds}`,
        });
      }
      return value;
    })
    .optional()
    .label("Duration (seconds)"),
  width: Joi.number().integer().min(160).max(3840).optional().label("Width"),
  output: Joi.string()
    .valid("binary", "base64", "json")
    .default("binary")
    .label("Output mode"),
});

export const unifiedSearchQuerySchema = Joi.object({
  q: Joi.string().trim().allow("").optional().label("Query"),
  search: Joi.string().trim().allow("").optional().label("Search"),
  regions: Joi.string().trim().allow("").optional().label("Regions"),
  region: Joi.string().trim().allow("").optional().label("Region"),
  lat: Joi.number().min(-90).max(90).optional().label("Latitude"),
  lng: Joi.number().min(-180).max(180).optional().label("Longitude"),
  maxDistanceKm: Joi.number()
    .positive()
    .max(500)
    .optional()
    .label("Max distance (km)"),
  limit: Joi.number().integer().min(1).max(500).default(20).label("Limit"),
  page: Joi.number().integer().min(1).default(1).label("Page"),
  geocodeFallback: Joi.boolean()
    .truthy("true", "1")
    .falsy("false", "0")
    .default(true)
    .label("Geocode fallback"),
  refresh: Joi.boolean()
    .truthy("true", "1")
    .falsy("false", "0")
    .default(false)
    .label("Refresh"),
}).and("lat", "lng");

export const unifiedNearestQuerySchema = Joi.object({
  lat: Joi.number().min(-90).max(90).required().label("Latitude"),
  lng: Joi.number().min(-180).max(180).required().label("Longitude"),
  limit: Joi.number().integer().min(1).max(50).default(5).label("Limit"),
  maxDistanceKm: Joi.number()
    .positive()
    .max(500)
    .optional()
    .label("Max distance (km)"),
  regions: Joi.string().trim().allow("").optional().label("Regions"),
  region: Joi.string().trim().allow("").optional().label("Region"),
  search: Joi.string().trim().allow("").optional().label("Search"),
  q: Joi.string().trim().allow("").optional().label("Query"),
  refresh: Joi.boolean()
    .truthy("true", "1")
    .falsy("false", "0")
    .default(false)
    .label("Refresh"),
});

export const unifiedSnapshotQuerySchema = Joi.object({
  q: Joi.string().trim().allow("").optional().label("Query"),
  search: Joi.string().trim().allow("").optional().label("Search"),
  lat: Joi.number().min(-90).max(90).optional().label("Latitude"),
  lng: Joi.number().min(-180).max(180).optional().label("Longitude"),
  regions: Joi.string().trim().allow("").optional().label("Regions"),
  region: Joi.string().trim().allow("").optional().label("Region"),
  maxCandidates: Joi.number()
    .integer()
    .min(1)
    .max(10)
    .default(4)
    .label("Max candidates"),
  maxDistanceKm: Joi.number()
    .positive()
    .max(500)
    .default(25)
    .label("Max distance (km)"),
  format: Joi.string()
    .valid("jpeg", "png", "webp")
    .optional()
    .label("Image format"),
  width: Joi.number().integer().min(160).max(3840).optional().label("Width"),
  output: Joi.string()
    .valid("binary", "base64", "json")
    .default("binary")
    .label("Output mode"),
  refresh: Joi.boolean()
    .truthy("true", "1")
    .falsy("false", "0")
    .default(false)
    .label("Refresh"),
})
  .and("lat", "lng")
  .or("q", "search", "lat");

export const unifiedClipQuerySchema = Joi.object({
  q: Joi.string().trim().allow("").optional().label("Query"),
  search: Joi.string().trim().allow("").optional().label("Search"),
  lat: Joi.number().min(-90).max(90).optional().label("Latitude"),
  lng: Joi.number().min(-180).max(180).optional().label("Longitude"),
  regions: Joi.string().trim().allow("").optional().label("Regions"),
  region: Joi.string().trim().allow("").optional().label("Region"),
  maxCandidates: Joi.number()
    .integer()
    .min(1)
    .max(8)
    .default(3)
    .label("Max candidates"),
  maxDistanceKm: Joi.number()
    .positive()
    .max(500)
    .default(25)
    .label("Max distance (km)"),
  duration: Joi.number()
    .integer()
    .min(1)
    .custom((value, helpers) => {
      const maxSeconds = getSettings().capture.maxClipDurationSeconds;
      if (value > maxSeconds) {
        return helpers.message({
          custom: `Duration (seconds) must be less than or equal to ${maxSeconds}`,
        });
      }
      return value;
    })
    .optional()
    .label("Duration (seconds)"),
  width: Joi.number().integer().min(160).max(3840).optional().label("Width"),
  output: Joi.string()
    .valid("binary", "base64", "json")
    .default("binary")
    .label("Output mode"),
  refresh: Joi.boolean()
    .truthy("true", "1")
    .falsy("false", "0")
    .default(false)
    .label("Refresh"),
})
  .and("lat", "lng")
  .or("q", "search", "lat");
