import { Router } from "express";
import multer from "multer";
import {
  uploadCatalogue,
  getProducts,
} from "../controllers/productController.js";

const router = Router();

const upload = multer({
  dest: "uploads/",
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    const fileName = file.originalname.toLowerCase();

    if (!fileName.endsWith(".xlsx") && !fileName.endsWith(".csv")) {
      return callback(new Error("Only XLSX and CSV files are allowed."));
    }

    callback(null, true);
  },
});

router.post("/import", upload.single("file"), uploadCatalogue);
router.get("/", getProducts);

export default router;
