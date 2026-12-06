const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorizeRoles('admin'));

router.get('/reports', adminController.getReports);
router.get('/users', adminController.listUsers);
router.patch('/users/:id', adminController.updateUser);

module.exports = router;
