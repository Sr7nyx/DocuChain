const mongoose = require("mongoose");
const monogoURI= process.env.MONGODB_URI;

mongoose
  .connect(monogoURI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));