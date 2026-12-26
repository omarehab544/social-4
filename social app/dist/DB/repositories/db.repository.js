"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DBRepository = void 0;
class DBRepository {
    model;
    constructor(model) {
        this.model = model;
    }
    create = async (data) => {
        const [doc] = await this.model.create([data]);
        return doc;
    };
    insertMany = async (data) => {
        return await this.model.insertMany(data);
    };
    findOne = async ({ filter, projection, options, }) => {
        return await this.model.findOne(filter, projection, options);
    };
    find = async ({ filter, options = {}, }) => {
        let query = this.model.find(filter);
        if (options.sort)
            query = query.sort(options.sort);
        if (options.select)
            query = query.select(options.select);
        if (options.limit)
            query = query.limit(options.limit);
        if (options.skip)
            query = query.skip(options.skip);
        if (options.populate)
            query = query.populate(options.populate);
        return await query.exec();
    };
    findById = async ({ id, projection, options, }) => {
        return await this.model.findById(id, projection, options);
    };
    findOneAndUpdate = async ({ filter, update, options = {}, }) => {
        return await this.model.findOneAndUpdate(filter, update, { runValidators: true, ...options });
    };
    findByIdAndUpdate = async ({ id, update, options = {}, }) => {
        return await this.model.findByIdAndUpdate(id, update, { returnDocument: "after", runValidators: true, ...options });
    };
    updateMany = async ({ filter, update }) => {
        return await this.model.updateMany(filter, update, { runValidators: true });
    };
    findOneAndDelete = async ({ filter }) => {
        return await this.model.findOneAndDelete(filter);
    };
    countDocuments = async ({ filter }) => {
        return await this.model.countDocuments(filter);
    };
    deleteMany = async ({ filter }) => {
        return await this.model.deleteMany(filter);
    };
}
exports.DBRepository = DBRepository;
