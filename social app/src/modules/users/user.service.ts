import type { Request, Response } from "express";
import type { Model, Types } from "mongoose";
import { AppError } from "../../common/utils/globalErrorHandling.js";
import userModel, { type IUser } from "../../DB/models/userModel.js";
import followModel from "../../DB/models/followModel.js";
import { FollowStatusEnum } from "../../common/enum/user.enum.js";
import { Decrypt } from "../../common/middleware/security/encrypt.js";
import { CompareHash } from "../../common/middleware/security/hash.js";
import { REFRESH_EXPIRES_IN } from "../auth/auth.helper.js";
import { setValue } from "../../common/service/redis.service.js";
import { notify, removeNotifications } from "../notifications/notification.helper.js";
import { NotificationTypeEnum } from "../../common/enum/notification.enum.js";
import {
  searchUsersSchema,
  type GetUserProfileDto,
  type UpdatePasswordDto,
  type UpdatePrivacyDto,
  type UpdateProfileDto,
} from "./user.validation.js";

class UserService {
  private readonly _userModel = userModel as Model<IUser>;
  private readonly _followModel = followModel;

  private canView = async (viewerId: Types.ObjectId, target: { _id: Types.ObjectId; isPrivate?: boolean }) => {
    if (!target.isPrivate || viewerId.equals(target._id)) return true;

    const follow = await this._followModel.exists({
      follower: viewerId,
      following: target._id,
      status: FollowStatusEnum.accepted,
    });
    return !!follow;
  };

  private notifyAccepted = async (userId: Types.ObjectId, followerIds: Types.ObjectId[]) => {
    if (!followerIds.length) return;

    await removeNotifications({
      recipient_id: userId,
      sender_id: { $in: followerIds },
      type: NotificationTypeEnum.followRequest,
    });
    await notify(
      ...followerIds.map((followerId) => ({
        recipient_id: followerId,
        sender_id: userId,
        type: NotificationTypeEnum.followAccepted,
        target_id: userId,
      }))
    );
  };

  //===============================getMyProfile==========================================

  getMyProfile = async (req: Request, res: Response) => {
    const user = req.user!;

    res.status(200).json({
      message: "done",
      user: {
        _id: user._id,
        fName: user.fName,
        lName: user.lName,
        email: user.email,
        gender: user.gender,
        phone: user.phone ? Decrypt(user.phone) : undefined,
        profileImage: user.profileImage,
        isPrivate: !!user.isPrivate,
      },
    });
  };

  //===============================updateProfile==========================================

  updateProfile = async (req: Request, res: Response) => {
    const { fName, lName, gender, phone }: UpdateProfileDto = req.body;

    const user = await this._userModel.findByIdAndUpdate(
      req.user!._id,
      {
        ...(fName && { fName }),
        ...(lName && { lName }),
        ...(gender && { gender }),
        ...(phone && { phone }),
      },
      { returnDocument: "after", runValidators: true }
    );
    if (!user) throw new AppError("user not exist", 404);

    res.status(200).json({
      message: "profile updated",
      user: {
        _id: user._id,
        fName: user.fName,
        lName: user.lName,
        email: user.email,
        gender: user.gender,
        phone: user.phone ? Decrypt(user.phone) : undefined,
        profileImage: user.profileImage,
        isPrivate: !!user.isPrivate,
      },
    });
  };

  //===============================getUserProfile==========================================

  getUserProfile = async (req: Request, res: Response) => {
    const { userId } = req.params as GetUserProfileDto;

    const user = await this._userModel
      .findOne({ _id: userId, isConfirmed: true })
      .select("fName lName gender profileImage isPrivate");
    if (!user) throw new AppError("user not exist", 404);

    res.status(200).json({ message: "done", user });
  };

  //===============================follow==========================================

  follow = async (req: Request, res: Response) => {
    const { userId } = req.params as GetUserProfileDto;
    const me = req.user!;

    const target = await this._userModel.findOne({ _id: userId, isConfirmed: true });
    if (!target) throw new AppError("user not exist", 404);

    const alreadyFollow = await this._followModel.findOne({ follower: me._id, following: target._id });
    if (alreadyFollow) {
      throw new AppError(
        alreadyFollow.status === FollowStatusEnum.pending
          ? "follow request already sent"
          : "you already follow this user",
        409
      );
    }

    const status = target.isPrivate ? FollowStatusEnum.pending : FollowStatusEnum.accepted;

    await this._followModel.create({ follower: me._id, following: target._id, status });

    await notify({
      recipient_id: target._id,
      sender_id: me._id,
      type: status === FollowStatusEnum.pending ? NotificationTypeEnum.followRequest : NotificationTypeEnum.follow,
      target_id: me._id,
    });

    res.status(201).json({
      message: status === FollowStatusEnum.pending ? "follow request sent" : "followed",
    });
  };

  //===============================unfollow==========================================

  unfollow = async (req: Request, res: Response) => {
    const { userId } = req.params as GetUserProfileDto;
    const me = req.user!;

    const deleted = await this._followModel.findOneAndDelete({ follower: me._id, following: userId });
    if (!deleted) throw new AppError("you don't follow this user", 404);

    await removeNotifications({
      recipient_id: deleted.following,
      sender_id: me._id,
      type: { $in: [NotificationTypeEnum.follow, NotificationTypeEnum.followRequest] },
    });

    res.status(200).json({ message: "unfollowed" });
  };

  //===============================getFollowers==========================================

  getFollowers = async (req: Request, res: Response) => {
    const { userId } = req.params as GetUserProfileDto;

    const target = await this._userModel.findOne({ _id: userId, isConfirmed: true }).select("isPrivate");
    if (!target) throw new AppError("user not exist", 404);

    if (!(await this.canView(req.user!._id, target))) throw new AppError("this account is private", 403);

    const followers = await this._followModel
      .find({ following: userId, status: FollowStatusEnum.accepted })
      .populate("follower", "fName lName profileImage");

    res.status(200).json({
      message: "done",
      count: followers.length,
      followers: followers.map((f) => f.follower),
    });
  };

  //===============================getFollowing==========================================

  getFollowing = async (req: Request, res: Response) => {
    const { userId } = req.params as GetUserProfileDto;

    const target = await this._userModel.findOne({ _id: userId, isConfirmed: true }).select("isPrivate");
    if (!target) throw new AppError("user not exist", 404);

    if (!(await this.canView(req.user!._id, target))) throw new AppError("this account is private", 403);

    const following = await this._followModel
      .find({ follower: userId, status: FollowStatusEnum.accepted })
      .populate("following", "fName lName profileImage");

    res.status(200).json({
      message: "done",
      count: following.length,
      following: following.map((f) => f.following),
    });
  };

  //===============================searchUsers==========================================

  searchUsers = async (req: Request, res: Response) => {
    const { q, page, limit } = searchUsersSchema.query.parse(req.query);
    const me = req.user!;

    const safeQuery = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(safeQuery, "i");

    const filter = {
      _id: { $ne: me._id },
      isConfirmed: true,
      $or: [{ fName: regex }, { lName: regex }],
    };

    const [users, total] = await Promise.all([
      this._userModel
        .find(filter)
        .select("fName lName profileImage")
        .skip((page - 1) * limit)
        .limit(limit),
      this._userModel.countDocuments(filter),
    ]);

    res.status(200).json({
      message: "done",
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      users,
    });
  };

  //===============================suggestions==========================================

  suggestions = async (req: Request, res: Response) => {
    const me = req.user!;
    const LIMIT = 10;

    const myFollowing = await this._followModel.find({ follower: me._id }).distinct("following");
    const exclude = [me._id, ...myFollowing];

    const friendsOfFriends = await this._followModel
      .find({
        follower: { $in: myFollowing },
        following: { $nin: exclude },
        status: FollowStatusEnum.accepted,
      })
      .distinct("following");

    const suggested = await this._userModel
      .find({ _id: { $in: friendsOfFriends }, isConfirmed: true })
      .select("fName lName profileImage")
      .limit(LIMIT);

    if (suggested.length < LIMIT) {
      const more = await this._userModel
        .find({ _id: { $nin: [...exclude, ...friendsOfFriends] }, isConfirmed: true })
        .select("fName lName profileImage")
        .sort({ createdAt: -1 })
        .limit(LIMIT - suggested.length);

      suggested.push(...more);
    }

    res.status(200).json({ message: "done", users: suggested });
  };

  //===============================updatePrivacy==========================================

  updatePrivacy = async (req: Request, res: Response) => {
    const { isPrivate }: UpdatePrivacyDto = req.body;
    const me = req.user!;

    await this._userModel.updateOne({ _id: me._id }, { isPrivate });

    if (!isPrivate) {
      const pending = await this._followModel.find({ following: me._id, status: FollowStatusEnum.pending });
      await this._followModel.updateMany(
        { _id: { $in: pending.map((f) => f._id) } },
        { status: FollowStatusEnum.accepted }
      );
      await this.notifyAccepted(me._id, pending.map((f) => f.follower));
    }

    res.status(200).json({ message: `account is now ${isPrivate ? "private" : "public"}` });
  };

  //===============================updatePassword==========================================

  updatePassword = async (req: Request, res: Response) => {
    const { oldPassword, newPassword }: UpdatePasswordDto = req.body;
    const me = req.user!;

    if (!(await CompareHash(oldPassword, me.password))) throw new AppError("invalid old password", 400);

    me.password = newPassword;
    await me.save();

    await setValue({
      key: `logout_all::${me._id}`,
      value: Math.floor(Date.now() / 1000),
      ttl: REFRESH_EXPIRES_IN,
    });

    res.status(200).json({ message: "password updated, please login again" });
  };

  //===============================getFollowRequests==========================================

  getFollowRequests = async (req: Request, res: Response) => {
    const me = req.user!;

    const requests = await this._followModel
      .find({ following: me._id, status: FollowStatusEnum.pending })
      .populate("follower", "fName lName profileImage");

    res.status(200).json({
      message: "done",
      count: requests.length,
      requests: requests.map((r) => r.follower),
    });
  };

  //===============================acceptFollowRequest==========================================

  acceptFollowRequest = async (req: Request, res: Response) => {
    const { userId } = req.params as GetUserProfileDto;
    const me = req.user!;

    const request = await this._followModel.findOneAndUpdate(
      { follower: userId, following: me._id, status: FollowStatusEnum.pending },
      { status: FollowStatusEnum.accepted }
    );
    if (!request) throw new AppError("follow request not exist", 404);

    await this.notifyAccepted(me._id, [request.follower]);

    res.status(200).json({ message: "follow request accepted" });
  };

  //===============================rejectFollowRequest==========================================

  rejectFollowRequest = async (req: Request, res: Response) => {
    const { userId } = req.params as GetUserProfileDto;
    const me = req.user!;

    const request = await this._followModel.findOneAndDelete({
      follower: userId,
      following: me._id,
      status: FollowStatusEnum.pending,
    });
    if (!request) throw new AppError("follow request not exist", 404);

    await removeNotifications({
      recipient_id: me._id,
      sender_id: request.follower,
      type: NotificationTypeEnum.followRequest,
    });

    res.status(200).json({ message: "follow request rejected" });
  };
}

export default new UserService();