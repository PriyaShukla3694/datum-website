const TeamMember = require('../models/TeamMember');
const fs = require('fs');
const path = require('path');

// @desc    Get all team members
// @route   GET /api/team
// @access  Public
const getTeamMembers = async (req, res) => {
  const members = await TeamMember.find({}).sort({ order: 1, name: 1 });
  res.json(members);
};

// @desc    Get single team member
// @route   GET /api/team/:id
// @access  Public
const getTeamMemberById = async (req, res) => {
  const member = await TeamMember.findById(req.params.id);

  if (member) {
    res.json(member);
  } else {
    res.status(404).json({ message: 'Team member not found' });
  }
};

// @desc    Create team member
// @route   POST /api/team
// @access  Private/Admin
const createTeamMember = async (req, res) => {
  const { name, role, photoUrl, linkedin, github, bio, skills, order, isActive } = req.body;
  
  let photoPath = '';
  if (req.file) {
    photoPath = `/uploads/team/${req.file.filename}`;
  }

  let parsedSkills = [];
  if (skills) {
    parsedSkills = Array.isArray(skills) ? skills : skills.split(',').map(s => s.trim());
  }

  const member = new TeamMember({
    name,
    role,
    photoUrl: photoUrl || '',
    photoPath,
    linkedin: linkedin || '',
    github: github || '',
    bio: bio || '',
    skills: parsedSkills,
    order: order || 0,
    isActive: isActive === undefined ? true : isActive,
  });

  const createdMember = await member.save();
  res.status(201).json(createdMember);
};

// @desc    Update team member
// @route   PUT /api/team/:id
// @access  Private/Admin
const updateTeamMember = async (req, res) => {
  const { name, role, photoUrl, linkedin, github, bio, skills, order, isActive } = req.body;

  const member = await TeamMember.findById(req.params.id);

  if (member) {
    member.name = name || member.name;
    member.role = role || member.role;
    member.photoUrl = photoUrl !== undefined ? photoUrl : member.photoUrl;
    member.linkedin = linkedin !== undefined ? linkedin : member.linkedin;
    member.github = github !== undefined ? github : member.github;
    member.bio = bio !== undefined ? bio : member.bio;
    member.order = order !== undefined ? order : member.order;
    member.isActive = isActive !== undefined ? isActive : member.isActive;

    if (skills) {
      member.skills = Array.isArray(skills) ? skills : skills.split(',').map(s => s.trim());
    }

    if (req.file) {
      if (member.photoPath) {
        const oldPath = path.join(__dirname, '..', member.photoPath);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      member.photoPath = `/uploads/team/${req.file.filename}`;
    }

    const updatedMember = await member.save();
    res.json(updatedMember);
  } else {
    res.status(404).json({ message: 'Team member not found' });
  }
};

// @desc    Delete team member
// @route   DELETE /api/team/:id
// @access  Private/Admin
const deleteTeamMember = async (req, res) => {
  const member = await TeamMember.findById(req.params.id);

  if (member) {
    if (member.photoPath) {
      const filePath = path.join(__dirname, '..', member.photoPath);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    
    await member.deleteOne();
    res.json({ message: 'Team member removed' });
  } else {
    res.status(404).json({ message: 'Team member not found' });
  }
};

module.exports = {
  getTeamMembers,
  getTeamMemberById,
  createTeamMember,
  updateTeamMember,
  deleteTeamMember,
};
