import mongoose from "mongoose";
import { DB_URI } from "../config/config.service.js";

const ConnectionDB = async () => {
  await mongoose.connect(DB_URI);
  console.log("DB connected successfully");
};

export default ConnectionDB;
