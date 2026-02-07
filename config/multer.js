import multer from "multer";

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
    console.log('Recieved file:', file);
    console.log('MIME type:', file.mimetype);
    console.log('Original name:', file.originalname);

    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    const fileExtension = file.originalname.toLowerCase().split('.').pop();
    const allowedExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
    
    if (allowedMimeTypes.includes(file.mimetype) || allowedExtensions.includes(fileExtension)) {
        console.log('✅ File accepted');
        cb(null, true);
    } else {
        console.log('❌ File rejected');
        cb(new Error(`Only image files are allowed! Received: ${file.mimetype}`), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

export default upload;