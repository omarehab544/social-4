import type {
  HydratedDocument,
  Model,
  PopulateOptions,
  ProjectionType,
  QueryFilter,
  QueryOptions,
  UpdateQuery,
} from "mongoose";

export abstract class DBRepository<T> {
  constructor(public readonly model: Model<T>) {}

  create = async (data: Partial<T>): Promise<HydratedDocument<T>> => {
    const [doc] = await this.model.create([data]);
    return doc as HydratedDocument<T>;
  };

  insertMany = async (data: Partial<T>[]) => {
    return await this.model.insertMany(data as any[]);
  };

  findOne = async ({
    filter,
    projection,
    options,
  }: {
    filter: QueryFilter<T>;
    projection?: ProjectionType<T>;
    options?: QueryOptions<T>;
  }) => {
    return await this.model.findOne(filter, projection, options);
  };

  find = async ({
    filter,
    options = {},
  }: {
    filter: QueryFilter<T>;
    options?: QueryOptions<T>;
  }) => {
    let query = this.model.find(filter);
    if (options.sort) query = query.sort(options.sort);
    if (options.select) query = query.select(options.select);
    if (options.limit) query = query.limit(options.limit);
    if (options.skip) query = query.skip(options.skip);
    if (options.populate) query = query.populate(options.populate as PopulateOptions);
    return await query.exec();
  };

  findById = async ({
    id,
    projection,
    options,
  }: {
    id: unknown;
    projection?: ProjectionType<T>;
    options?: QueryOptions<T>;
  }) => {
    return await this.model.findById(id, projection, options);
  };

  findOneAndUpdate = async ({
    filter,
    update,
    options = {},
  }: {
    filter: QueryFilter<T>;
    update: UpdateQuery<T>;
    options?: QueryOptions<T>;
  }) => {
    return await this.model.findOneAndUpdate(filter, update, { runValidators: true, ...options });
  };

  findByIdAndUpdate = async ({
    id,
    update,
    options = {},
  }: {
    id: unknown;
    update: UpdateQuery<T>;
    options?: QueryOptions<T>;
  }) => {
    return await this.model.findByIdAndUpdate(id, update, { returnDocument: "after", runValidators: true, ...options });
  };

  updateMany = async ({ filter, update }: { filter: QueryFilter<T>; update: UpdateQuery<T> }) => {
    return await this.model.updateMany(filter, update, { runValidators: true });
  };

  findOneAndDelete = async ({ filter }: { filter: QueryFilter<T> }) => {
    return await this.model.findOneAndDelete(filter);
  };

  countDocuments = async ({ filter }: { filter: QueryFilter<T> }) => {
    return await this.model.countDocuments(filter);
  };

  deleteMany = async ({ filter }: { filter: QueryFilter<T> }) => {
    return await this.model.deleteMany(filter);
  };
}