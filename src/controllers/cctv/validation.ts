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
