import * as taskService from '../services/taskService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  resolveToday,
  validateId,
  validateListQuery,
  validateStatus,
  validateTask,
} from '../utils/validators.js';

export const create = asyncHandler(async (req, res) => {
  const task = await taskService.createTask(
    req.user.id,
    validateTask(req.body),
    resolveToday(req.query.today),
  );
  sendSuccess(res, { statusCode: 201, message: 'Task created.', data: { task } });
});

export const getAll = asyncHandler(async (req, res) => {
  const result = await taskService.listTasks(req.user.id, validateListQuery(req.query));
  sendSuccess(res, { data: result });
});

export const getById = asyncHandler(async (req, res) => {
  const task = await taskService.getTask(
    req.user.id,
    validateId(req.params.id),
    resolveToday(req.query.today),
  );
  sendSuccess(res, { data: { task } });
});

export const update = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(
    req.user.id,
    validateId(req.params.id),
    validateTask(req.body, { partial: true }),
    resolveToday(req.query.today),
  );
  sendSuccess(res, { message: 'Task updated.', data: { task } });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(
    req.user.id,
    validateId(req.params.id),
    { status: validateStatus(req.body) },
    resolveToday(req.query.today),
  );
  sendSuccess(res, { message: 'Task status updated.', data: { task } });
});

export const remove = asyncHandler(async (req, res) => {
  await taskService.deleteTask(req.user.id, validateId(req.params.id));
  sendSuccess(res, { message: 'Task deleted.' });
});

export const statistics = asyncHandler(async (req, res) => {
  const stats = await taskService.getStatistics(req.user.id, resolveToday(req.query.today));
  sendSuccess(res, { data: { statistics: stats } });
});
