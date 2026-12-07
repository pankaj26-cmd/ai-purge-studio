package com.aipurge.studio;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;

/**
 * Lightweight, dependency-free FileProvider for sharing cleaned photos/videos
 * directly to installed social media apps via Intent.ACTION_SEND / ACTION_SEND_MULTIPLE.
 */
public class ShareFileProvider extends ContentProvider {

    public static final String AUTHORITY = "com.aipurge.studio.shareprovider";

    @Override
    public boolean onCreate() {
        return true;
    }

    private File resolveTargetFile(Uri uri) throws FileNotFoundException {
        if (getContext() == null || uri == null) {
            throw new FileNotFoundException("Invalid share context");
        }
        String relName = uri.getLastPathSegment();
        if (relName == null || relName.isEmpty()) {
            throw new FileNotFoundException("Missing shared filename");
        }
        String safeName = new File(relName).getName();
        File shareDir = new File(getContext().getCacheDir(), "share_out");
        File target = new File(shareDir, safeName);
        try {
            String baseCanon = shareDir.getCanonicalPath();
            String targetCanon = target.getCanonicalPath();
            if (!targetCanon.startsWith(baseCanon + File.separator)) {
                throw new FileNotFoundException("Blocked invalid share path");
            }
        } catch (IOException ioe) {
            throw new FileNotFoundException("Invalid share path");
        }
        if (!target.exists() || !target.isFile()) {
            throw new FileNotFoundException("Shared file missing: " + safeName);
        }
        return target;
    }

    public static String inferMimeType(String name) {
        if (name == null) return "application/octet-stream";
        String lower = name.toLowerCase();
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".gif")) return "image/gif";
        if (lower.endsWith(".mp4") || lower.endsWith(".m4v")) return "video/mp4";
        if (lower.endsWith(".mov")) return "video/quicktime";
        if (lower.endsWith(".webm")) return "video/webm";
        if (lower.endsWith(".mkv")) return "video/x-matroska";
        if (lower.endsWith(".zip")) return "application/zip";
        return "application/octet-stream";
    }

    @Override
    public String getType(Uri uri) {
        return inferMimeType(uri != null ? uri.getLastPathSegment() : null);
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        File file = resolveTargetFile(uri);
        return ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] selectionArgs, String sortOrder) {
        File file;
        try {
            file = resolveTargetFile(uri);
        } catch (FileNotFoundException e) {
            return new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
        }

        if (projection == null) {
            projection = new String[]{
                OpenableColumns.DISPLAY_NAME,
                OpenableColumns.SIZE,
                MediaStore.MediaColumns.MIME_TYPE
            };
        }

        String[] cols = new String[projection.length];
        Object[] vals = new Object[projection.length];
        int i = 0;
        for (String col : projection) {
            if (OpenableColumns.DISPLAY_NAME.equals(col)) {
                cols[i] = OpenableColumns.DISPLAY_NAME;
                vals[i] = file.getName();
                i++;
            } else if (OpenableColumns.SIZE.equals(col)) {
                cols[i] = OpenableColumns.SIZE;
                vals[i] = file.length();
                i++;
            } else if (MediaStore.MediaColumns.MIME_TYPE.equals(col)) {
                cols[i] = MediaStore.MediaColumns.MIME_TYPE;
                vals[i] = inferMimeType(file.getName());
                i++;
            }
        }

        String[] usedCols = new String[i];
        Object[] usedVals = new Object[i];
        System.arraycopy(cols, 0, usedCols, 0, i);
        System.arraycopy(vals, 0, usedVals, 0, i);

        MatrixCursor cursor = new MatrixCursor(usedCols, 1);
        cursor.addRow(usedVals);
        return cursor;
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        return null;
    }

    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) {
        return 0;
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) {
        return 0;
    }
}
