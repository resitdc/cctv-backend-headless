import { Response, NextFunction, Request } from "express";
import { convertKeysToCamel } from "./helpers";

export const successResponse = (
  res: Response,
  statusCode: number,
  results: unknown,
  message?: string
) => {
  const responseBody: Record<string, unknown> = {
    success: true,
    message: message || "Operation successful",
  };

  if (results !== null && results !== undefined) {
    responseBody.results = results;
  }

  res.status(statusCode).json(convertKeysToCamel(responseBody));
};

export const errorResponse = (
  res: Response,
  statusCode: number,
  message: string,
  errors?: unknown
) => {
  const responseBody: Record<string, unknown> = {
    success: false,
    message,
  };

  if (errors) {
    responseBody.errors = errors;
  }

  res.status(statusCode).json(responseBody);
};

export const successListResponse = (
  res: Response,
  statusCode: number,
  data: unknown[],
  total: number,
  limit: number,
  page: number,
  message?: string
) => {
  const pageCount = limit > 0 ? Math.ceil(total / limit) : total > 0 ? 1 : 0;

  const responseBody = {
    success: true,
    message: message || "Data retrieved successfully",
    results: data,
    pagination: {
      total,
      limit,
      totalPage: pageCount,
      totalData: total,
      page,
    },
  };

  res.status(statusCode).json(convertKeysToCamel(responseBody));
};

export const errorHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal Server Error";

  errorResponse(res, statusCode, message, err.errors);
};
