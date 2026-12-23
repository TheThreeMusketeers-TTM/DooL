package com.dool.global.storage;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Optional;
import java.util.Set;

/**
 * 허용하는 파일 형식. 확장자만 믿지 않고 파일 앞부분 바이트(시그니처)도 확인한다.
 * 예: 글자 파일 이름만 .jpg로 바꾼 것은 거부한다.
 */
public enum FileFormat {
    JPEG(UploadKind.IMAGE, "image/jpeg", "jpg", Set.of("jpg", "jpeg")),
    PNG(UploadKind.IMAGE, "image/png", "png", Set.of("png")),
    WEBP(UploadKind.IMAGE, "image/webp", "webp", Set.of("webp")),
    HEIC(UploadKind.IMAGE, "image/heic", "heic", Set.of("heic")),
    HEIF(UploadKind.IMAGE, "image/heif", "heif", Set.of("heif")),
    MP4(UploadKind.VIDEO, "video/mp4", "mp4", Set.of("mp4")),
    M4V(UploadKind.VIDEO, "video/x-m4v", "m4v", Set.of("m4v")),
    MOV(UploadKind.VIDEO, "video/quicktime", "mov", Set.of("mov"));

    /** 시그니처 확인에 필요한 앞부분 길이 */
    public static final int HEADER_LENGTH = 12;

    private static final byte[] JPEG_MAGIC = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};
    private static final byte[] PNG_MAGIC = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'};
    /** HEIC·HEIF는 ftyp 상자 뒤 브랜드 이름으로 구분한다 */
    private static final Set<String> HEIF_BRANDS =
            Set.of("heic", "heix", "hevc", "hevx", "heim", "heis", "hevm", "hevs", "mif1", "msf1");
    /** 옛 QuickTime(.mov)은 ftyp 없이 이런 상자로 시작하기도 한다 */
    private static final Set<String> MOV_ATOMS = Set.of("moov", "mdat", "wide", "free", "skip", "pnot");

    private final UploadKind kind;
    private final String contentType;
    private final String savedExtension;
    private final Set<String> extensions;

    FileFormat(UploadKind kind, String contentType, String savedExtension, Set<String> extensions) {
        this.kind = kind;
        this.contentType = contentType;
        this.savedExtension = savedExtension;
        this.extensions = extensions;
    }

    /** 이 종류(사진/영상)에서 허용하는 확장자인지. 대소문자는 가리지 않는다 */
    public static Optional<FileFormat> of(UploadKind kind, String extension) {
        String ext = extension.toLowerCase();
        return Arrays.stream(values())
                .filter(f -> f.kind == kind && f.extensions.contains(ext))
                .findFirst();
    }

    /** 파일 앞부분(최대 HEADER_LENGTH 바이트)이 이 형식의 시그니처와 맞는지 */
    public boolean matches(byte[] header) {
        return switch (this) {
            case JPEG -> startsWith(header, JPEG_MAGIC);
            case PNG -> startsWith(header, PNG_MAGIC);
            case WEBP -> ascii(header, 0, 4).equals("RIFF") && ascii(header, 8, 4).equals("WEBP");
            case HEIC, HEIF -> isFtyp(header) && HEIF_BRANDS.contains(ascii(header, 8, 4));
            case MP4, M4V -> isFtyp(header);
            case MOV -> isFtyp(header) || MOV_ATOMS.contains(ascii(header, 4, 4));
        };
    }

    public UploadKind kind() {
        return kind;
    }

    public String contentType() {
        return contentType;
    }

    /** 저장할 때 붙이는 확장자 (jpeg도 jpg로 맞춘다) */
    public String savedExtension() {
        return savedExtension;
    }

    private static boolean isFtyp(byte[] header) {
        return ascii(header, 4, 4).equals("ftyp");
    }

    private static boolean startsWith(byte[] header, byte[] magic) {
        if (header.length < magic.length) {
            return false;
        }
        for (int i = 0; i < magic.length; i++) {
            if (header[i] != magic[i]) {
                return false;
            }
        }
        return true;
    }

    private static String ascii(byte[] header, int offset, int length) {
        if (header.length < offset + length) {
            return "";
        }
        return new String(header, offset, length, StandardCharsets.US_ASCII);
    }
}
