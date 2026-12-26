import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import { Op, QueryTypes } from 'sequelize';
import { v2 as cloudinary } from 'cloudinary';
import auth from '../../middleware/auth.js';
import { sequelize } from '../../database/connection.js';
import { Comment, Meme, MemeTag, Tag, User, UserBadge, Vote } from '../../models/index.js';
import { pageOptions, parseId } from '../../utils/ids.js';
import { toMeme } from '../../utils/serializers.js';
import { removeLocalUpload, storeImageData } from '../../utils/uploads.js';

const router = express.Router();
const creatorInclude = { model: User, as: 'creator', attributes: ['id', 'username', 'profilePicture'] };
const tagsInclude = { model: Tag, as: 'tags', attributes: ['name'], through: { attributes: [] } };
const commentIncludes = [
  creatorInclude,
  tagsInclude,
  {
    model: Comment,
    as: 'comments',
    separate: true,
    order: [['createdAt', 'ASC']],
    include: [{ model: User, as: 'user', attributes: ['id', 'username', 'profilePicture'] }],
  },
];

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

function timeFrameWhere(timeFrame) {
  const durations = { '24h': 24 * 60 * 60 * 1000, week: 7 * 24 * 60 * 60 * 1000, month: 30 * 24 * 60 * 60 * 1000 };
  return durations[timeFrame] ? { createdAt: { [Op.gte]: new Date(Date.now() - durations[timeFrame]) } } : {};
}

function normalizeTags(value) {
  if (value == null) value = [];
  if (!Array.isArray(value)) throw new Error('Tags must be a list');
  const tags = [...new Set(value.map((tag) => String(tag).trim().replace(/^#/, '').toLowerCase()).filter(Boolean))];
  if (tags.length < 1 || tags.length > 3 || tags.some((tag) => tag.length > 32)) {
    throw new Error('Choose between 1 and 3 tags');
  }
  return tags;
}

function wordCount(value) {
  const trimmed = String(value || '').trim();
  return trimmed ? trimmed.split(/\s+/u).length : 0;
}

async function attachTags(meme, tagNames, transaction) {
  const rows = [];
  for (const name of tagNames) {
    const [tag] = await Tag.findOrCreate({ where: { name }, transaction });
    rows.push(tag);
  }
  await meme.setTags(rows, { transaction });
}

async function withCommentCounts(records) {
  const ids = records.map((meme) => meme.id);
  if (!ids.length) return [];
  const rows = await Comment.findAll({
    attributes: ['memeId', [sequelize.fn('COUNT', sequelize.col('id')), 'commentCount']],
    where: { memeId: { [Op.in]: ids } },
    group: ['memeId'],
    raw: true,
  });
  const counts = new Map(rows.map((row) => [Number(row.memeId), Number(row.commentCount)]));
  return records.map((record) => {
    const serialized = toMeme(record);
    serialized.commentCount = counts.get(record.id) || 0;
    return serialized;
  });
}

router.get('/', async (req, res) => {
  try {
    const { page, limit, offset } = pageOptions(req.query);
    const where = timeFrameWhere(String(req.query.timeFrame || 'all'));
    const tagName = String(req.query.tag || '').trim().replace(/^#/, '').toLowerCase();
    const search = String(req.query.search || '').trim().slice(0, 100);
    const requestedIds = String(req.query.ids || '')
      .split(',')
      .map((value) => parseId(value))
      .filter(Boolean);
    const includes = [creatorInclude, {
      ...tagsInclude,
      ...(tagName ? { where: { name: tagName }, required: true } : {}),
    }];

    if (req.query.ids !== undefined) {
      where.id = requestedIds.length ? { [Op.in]: [...new Set(requestedIds)] } : { [Op.in]: [] };
    }

    if (search) {
      const escapedSearch = search.replace(/[\\%_]/g, '\\$&');
      const searchPattern = `%${escapedSearch}%`;
      const tagSearchTerm = search.replace(/^#/, '').trim();
      const matches = [
        { title: { [Op.like]: searchPattern } },
        { description: { [Op.like]: searchPattern } },
      ];
      const [users, tags] = await Promise.all([
        User.findAll({ where: { username: { [Op.like]: searchPattern } }, attributes: ['id'] }),
        tagSearchTerm
          ? Tag.findAll({ where: { name: { [Op.like]: `%${tagSearchTerm}%` } }, attributes: ['id'] })
          : Promise.resolve([]),
      ]);
      if (users.length) matches.push({ creatorId: { [Op.in]: users.map((user) => user.id) } });
      if (tags.length) {
        const memeTags = await MemeTag.findAll({
          where: { tagId: { [Op.in]: tags.map((tag) => tag.id) } },
          attributes: ['memeId'],
        });
        if (memeTags.length) matches.push({ id: { [Op.in]: memeTags.map((memeTag) => memeTag.memeId) } });
      }
      where[Op.or] = matches;
    }

    const order = req.query.sort === 'top'
      ? [['upvotes', 'DESC'], ['createdAt', 'DESC']]
      : req.query.sort === 'hot'
        ? [['views', 'DESC'], ['upvotes', 'DESC'], ['createdAt', 'DESC']]
        : [['createdAt', 'DESC']];
    const { count, rows } = await Meme.findAndCountAll({
      where,
      include: includes,
      order,
      offset,
      limit,
      distinct: true,
    });
    const memes = await withCommentCounts(rows);
    return res.json({ memes, currentPage: page, totalPages: Math.ceil(count / limit), totalMemes: count, hasMore: count > offset + rows.length });
  } catch (error) {
    console.error('Error fetching memes:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

router.get('/trending-tags', async (req, res) => {
  try {
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const rows = await sequelize.query(
      `SELECT t.name AS tag, COUNT(mt.meme_id) AS count
       FROM tags t JOIN meme_tags mt ON mt.tag_id = t.id
       GROUP BY t.id, t.name ORDER BY count DESC, t.name ASC LIMIT :limit`,
      { replacements: { limit }, type: QueryTypes.SELECT }
    );
    return res.json(rows.map((row) => ({ tag: row.tag, count: Number(row.count) })));
  } catch (error) {
    console.error('Error fetching trending tags:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid meme ID' });
    const found = await Meme.findByPk(id);
    if (!found) return res.status(404).json({ message: 'Meme not found' });
    await found.increment('views');
    const meme = await Meme.findByPk(id, { include: commentIncludes });
    return res.json(toMeme(meme));
  } catch (error) {
    console.error('Error fetching meme:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

router.post('/', auth, async (req, res) => {
  let localImageUrl;
  try {
    const creatorId = parseId(req.user.userId);
    const title = String(req.body.title || '').trim();
    const rawDescription = String(req.body.description ?? '');
    const description = rawDescription.trim();
    const imageData = req.body.imageData;
    if (!creatorId) return res.status(401).json({ message: 'Token is not valid' });
    if (!title || title.length > 100 || !imageData) {
      return res.status(400).json({ message: 'A title of up to 100 characters and an image are required' });
    }
    if (rawDescription.length > 0 && !description) {
      return res.status(400).json({ message: 'Description cannot contain only spaces' });
    }
    if (wordCount(description) > 250) {
      return res.status(400).json({ message: 'Description must be 250 words or less' });
    }
    let tags;
    try { tags = normalizeTags(req.body.tags); } catch (error) { return res.status(400).json({ message: error.message }); }

    let imageUrl;
    if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_CLOUD_NAME !== 'demo') {
      const uploadResponse = await cloudinary.uploader.upload(imageData, { upload_preset: 'memes_upload' });
      imageUrl = uploadResponse.secure_url;
    } else {
      localImageUrl = await storeImageData(imageData, 'meme');
      imageUrl = localImageUrl;
    }

    let meme;
    await sequelize.transaction(async (transaction) => {
      meme = await Meme.create({ title, description, imageUrl, creatorId }, { transaction });
      await attachTags(meme, tags, transaction);
      const memeCount = await Meme.count({ where: { creatorId }, transaction });
      if (memeCount === 1) await UserBadge.findOrCreate({ where: { userId: creatorId, badge: 'first_upload' }, transaction });
      if (memeCount >= 10) await UserBadge.findOrCreate({ where: { userId: creatorId, badge: 'prolific_creator' }, transaction });
    });
    const result = await Meme.findByPk(meme.id, { include: [creatorInclude, tagsInclude] });
    return res.status(201).json({ message: 'Meme created successfully', meme: toMeme(result) });
  } catch (error) {
    if (localImageUrl) await removeLocalUpload(localImageUrl).catch(() => {});
    console.error('Error creating meme:', error);
    if (error.message?.includes('data URL') || error.message?.includes('image') || error.message?.includes('15 MB')) {
      return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({ message: 'Server error' });
  }
});

async function castVote(req, res, voteType) {
  const memeId = parseId(req.params.id);
  const userId = parseId(req.user.userId);
  if (!memeId) return res.status(400).json({ message: 'Invalid meme ID' });
  if (!userId) return res.status(401).json({ message: 'Token is not valid' });

  try {
    const result = await sequelize.transaction(async (transaction) => {
      const meme = await Meme.findByPk(memeId, { transaction, lock: transaction.LOCK.UPDATE });
      if (!meme) return { error: 'Meme not found', status: 404 };
      const existing = await Vote.findOne({ where: { memeId, userId }, transaction, lock: transaction.LOCK.UPDATE });
      if (existing?.voteType === voteType) {
        await existing.destroy({ transaction });
        await meme.decrement(voteType === 'up' ? 'upvotes' : 'downvotes', { transaction });
        await meme.reload({ transaction });
        return { meme, removed: true };
      }

      const oldType = existing?.voteType;
      if (existing) await existing.update({ voteType }, { transaction });
      else await Vote.create({ memeId, userId, voteType }, { transaction });

      if (!oldType) await meme.increment(voteType === 'up' ? 'upvotes' : 'downvotes', { transaction });
      else {
        await meme.increment({ upvotes: voteType === 'up' ? 1 : -1, downvotes: voteType === 'down' ? 1 : -1 }, { transaction });
      }
      await meme.reload({ transaction });
      if (voteType === 'up' && meme.upvotes >= 100) {
        await UserBadge.findOrCreate({ where: { userId: meme.creatorId, badge: 'viral_post' }, transaction });
      }
      return { meme };
    });
    if (result.error) return res.status(result.status).json({ message: result.error });
    const meme = await Meme.findByPk(memeId, { include: [creatorInclude, tagsInclude] });
    let message;
    if (result.removed) {
      message = voteType === 'up' ? 'Meme unliked successfully' : 'Downvote removed successfully';
    } else {
      message = voteType === 'up' ? 'Meme upvoted successfully' : 'Meme downvoted successfully';
    }
    return res.json({ message, meme: toMeme(meme) });
  } catch (error) {
    console.error(`Error ${voteType}voting meme:`, error);
    return res.status(500).json({ message: 'Server error' });
  }
}

router.post('/:id/upvote', auth, (req, res) => castVote(req, res, 'up'));
router.post('/:id/downvote', auth, (req, res) => castVote(req, res, 'down'));

router.post('/:id/comments', auth, async (req, res) => {
  try {
    const memeId = parseId(req.params.id);
    const userId = parseId(req.user.userId);
    const text = String(req.body.text || '').trim();
    if (!memeId) return res.status(400).json({ message: 'Invalid meme ID' });
    if (!text) return res.status(400).json({ message: 'Comment text is required' });
    if (text.length > 140) return res.status(400).json({ message: 'Comment must be 140 characters or less' });
    const meme = await Meme.findByPk(memeId);
    if (!meme) return res.status(404).json({ message: 'Meme not found' });
    const comment = await Comment.create({ memeId, userId, text });
    const withUser = await Comment.findByPk(comment.id, {
      include: [{ model: User, as: 'user', attributes: ['id', 'username', 'profilePicture'] }],
    });

    const creatorCommentCount = await sequelize.query(
      `SELECT COUNT(c.id) AS total FROM comments c JOIN memes m ON m.id = c.meme_id WHERE m.creator_id = :creatorId`,
      { replacements: { creatorId: meme.creatorId }, type: QueryTypes.SELECT }
    );
    if (Number(creatorCommentCount[0]?.total) >= 50) {
      await UserBadge.findOrCreate({ where: { userId: meme.creatorId, badge: 'comment_king' } });
    }
    const user = withUser.user;
    return res.status(201).json({
      message: 'Comment added successfully',
      comment: {
        _id: String(withUser.id),
        text: withUser.text,
        createdAt: withUser.createdAt,
        user: { _id: String(user.id), username: user.username, profilePicture: user.profilePicture || '' },
      },
    });
  } catch (error) {
    console.error('Error adding comment:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const memeId = parseId(req.params.id);
    const userId = parseId(req.user.userId);
    if (!memeId) return res.status(400).json({ message: 'Invalid meme ID' });
    const meme = await Meme.findByPk(memeId);
    if (!meme) return res.status(404).json({ message: 'Meme not found' });
    if (meme.creatorId !== userId) return res.status(403).json({ message: 'Not authorized to delete this meme' });

    await meme.destroy();
    await removeLocalUpload(meme.imageUrl);
    if (meme.imageUrl.includes('res.cloudinary.com')) {
      const uploadPath = new URL(meme.imageUrl).pathname.split('/upload/')[1] || '';
      const publicId = uploadPath.replace(/^v\d+\//, '').replace(/\.[^.]+$/, '');
      if (publicId) await cloudinary.uploader.destroy(publicId);
    }
    return res.json({ message: 'Meme deleted successfully' });
  } catch (error) {
    console.error('Error deleting meme:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

export default router;
