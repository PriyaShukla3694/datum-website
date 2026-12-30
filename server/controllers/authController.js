const User = require('../models/User');
const jwt = require('jsonwebtoken');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const authUser = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });

  if (user && (await user.matchPassword(password))) {
    if (!user.isActive) {
      return res.status(401).json({ message: 'User account is disabled' });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
      permissions: getPermissions(user.role),
    });
  } else {
    res.status(401).json({ message: 'Invalid email or password' });
  }
};

// Helper for frontend permissions matching Django logic
const getPermissions = (role) => {
  const rolePermissions = {
    superadmin: [
      'events:create', 'events:edit', 'events:delete',
      'gallery:manage', 'users:view', 'users:manage',
      'team:manage'
    ],
    admin: [
      'events:create', 'events:edit', 'events:delete',
      'gallery:manage', 'users:view', 'team:manage'
    ],
    gallery_lead: [
      'events:create', 'events:edit', 'events:delete',
      'gallery:manage', 'users:view'
    ],
    event_manager: ['events:create', 'events:edit', 'events:delete'],
    viewer: [],
  };
  return rolePermissions[role] || [];
};

// @desc    Register a new admin user
// @route   POST /api/auth/register
// @access  Private/Admin
const registerUser = async (req, res) => {
  const { name, email, password, role } = req.body;

  const userExists = await User.findOne({ email });

  if (userExists) {
    return res.status(400).json({ message: 'User already exists' });
  }

  const user = await User.create({
    name,
    email,
    password,
    role: role || 'viewer',
  });

  if (user) {
    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } else {
    res.status(400).json({ message: 'Invalid user data' });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getUserProfile = async (req, res) => {
  const user = await User.findById(req.user._id);

  if (user) {
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      permissions: getPermissions(user.role),
    });
  } else {
    res.status(404).json({ message: 'User not found' });
  }
};

// @desc    Create initial superadmin setup
// @route   POST /api/auth/setup
// @access  Public (only works if no users exist)
const setupInitialAdmin = async (req, res) => {
  const count = await User.countDocuments({});
  if (count > 0) {
    return res.status(400).json({ message: 'Setup already completed' });
  }

  const { name, email, password } = req.body;

  const user = await User.create({
    name,
    email,
    password,
    role: 'superadmin',
  });

  res.status(201).json({
    message: 'Initial superadmin created successfully.',
    user: {
      name: user.name,
      email: user.email,
    }
  });
};

module.exports = {
  authUser,
  registerUser,
  getUserProfile,
  setupInitialAdmin,
};
