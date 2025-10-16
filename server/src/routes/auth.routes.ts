import { Router } from 'express';
import { login } from '../controllers/auth.controller';
import validateRequest from '../middleware/validate-request';
import { loginSchema } from '../schemas/auth.schema';

const router = Router();

router.post('/login', validateRequest({ body: loginSchema }), login);

export default router;
