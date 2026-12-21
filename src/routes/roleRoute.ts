import { PERMISSION_ACTION } from '@prisma/client';
import express from 'express';
import roleController from '../controllers/roleController';
import { checkPermission } from '../middlewares/permission';

const router = express.Router();

router.get('/options', roleController.getAllRoles);

router.get('/', checkPermission('role', PERMISSION_ACTION.READ), roleController.getAllRoles);

router.get('/:id', checkPermission('role', PERMISSION_ACTION.READ), roleController.getRoleById);

router.post('/', checkPermission('role', PERMISSION_ACTION.CREATE), roleController.createRole);

router.put('/:id', checkPermission('role', PERMISSION_ACTION.UPDATE), roleController.updateRole);

// Work hours (jam kerja): when enabled, users of the role can only log in inside these windows
router.get(
  '/:id/work-hours',
  checkPermission('role', PERMISSION_ACTION.READ),
  roleController.getRoleWorkHours,
);

router.put(
  '/:id/work-hours',
  checkPermission('role', PERMISSION_ACTION.UPDATE),
  roleController.updateRoleWorkHours,
);

router.delete('/:id', checkPermission('role', PERMISSION_ACTION.DELETE), roleController.deleteRole);

export default router;
