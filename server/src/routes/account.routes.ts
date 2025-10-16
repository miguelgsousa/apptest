import { Router } from 'express';
import {
  createAccountController,
  deleteAccountController,
  getAccountMetricsController,
  listAccountsController,
} from '../controllers/account.controller';
import authenticate from '../middleware/auth';
import validateRequest from '../middleware/validate-request';
import {
  accountIdParamSchema,
  createAccountSchema,
  listAccountsQuerySchema,
  metricsQuerySchema,
} from '../schemas/account.schema';

const router = Router();

router.use(authenticate);

router.get('/', validateRequest({ query: listAccountsQuerySchema }), listAccountsController);
router.post('/', validateRequest({ body: createAccountSchema }), createAccountController);
router.delete('/:id', validateRequest({ params: accountIdParamSchema }), deleteAccountController);
router.get(
  '/:id/metrics',
  validateRequest({ params: accountIdParamSchema, query: metricsQuerySchema }),
  getAccountMetricsController,
);

export default router;
