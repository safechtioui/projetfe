package com.siga.internshipflow.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Service
public class DocumentStorageService {

    private final Path basePath;
    private final AlfrescoStorageClient alfrescoStorageClient;

    public DocumentStorageService(@Value("${app.documents.storage-path:./generated/documents}") String storagePath,
                                  AlfrescoStorageClient alfrescoStorageClient) {
        this.basePath = Paths.get(storagePath).toAbsolutePath().normalize();
        this.alfrescoStorageClient = alfrescoStorageClient;
    }

    public StoredDocument store(Long candidatureId, String documentType, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Fichier document manquant");
        }
        if (candidatureId == null) {
            throw new IllegalArgumentException("Candidature document manquante");
        }

        if (alfrescoStorageClient.isEnabled()) {
            try {
                AlfrescoStorageClient.RemoteDocument remote = alfrescoStorageClient.store(candidatureId, documentType, file);
                return new StoredDocument(
                        remote.id(),
                        remote.location(),
                        remote.fileName(),
                        remote.contentType(),
                        remote.size(),
                        true
                );
            } catch (Exception ignored) {
                // Fallback local pour garder l'application operationnelle
            }
        }

        try {
            Path candidatureDir = basePath.resolve("candidature-" + candidatureId);
            Files.createDirectories(candidatureDir);

            String originalName = file.getOriginalFilename();
            String safeName = sanitizeFilename(originalName == null || originalName.isBlank() ? "document.bin" : originalName);
            String storedName = UUID.randomUUID() + "-" + safeName;
            Path target = candidatureDir.resolve(storedName);

            try (InputStream input = file.getInputStream()) {
                Files.copy(input, target, StandardCopyOption.REPLACE_EXISTING);
            }

            return new StoredDocument(
                    storedName,
                    target.toString(),
                    safeName,
                    file.getContentType(),
                    file.getSize(),
                    false
            );
        } catch (IOException ex) {
            throw new IllegalStateException("Impossible de stocker le document", ex);
        }
    }

    public StoredContent read(StoredDocument storedDocument, String fallbackFilename, String fallbackContentType) {
        if (storedDocument.external() && alfrescoStorageClient.isEnabled()) {
            try {
                AlfrescoStorageClient.DownloadedDocument remote = alfrescoStorageClient.download(
                        storedDocument.storageId(),
                        fallbackFilename,
                        fallbackContentType
                );
                return new StoredContent(
                        new NamedDownloadResource(remote.bytes(), remote.fileName()),
                        remote.fileName(),
                        remote.contentType()
                );
            } catch (Exception ignored) {
                // Fallback local below if metadata points to local path
            }
        }

        Path path = resolve(storedDocument.storagePath());
        if (!Files.exists(path)) {
            throw new IllegalArgumentException("Fichier document introuvable");
        }
        return new StoredContent(
                new FileSystemResource(path),
                fallbackFilename,
                fallbackContentType
        );
    }

    public Path resolve(String relativeOrAbsolutePath) {
        if (relativeOrAbsolutePath == null || relativeOrAbsolutePath.isBlank()) {
            throw new IllegalArgumentException("Chemin document introuvable");
        }
        Path path = Paths.get(relativeOrAbsolutePath);
        if (!path.isAbsolute()) {
            path = basePath.resolve(relativeOrAbsolutePath);
        }
        return path.normalize();
    }

    private String sanitizeFilename(String filename) {
        return filename.replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    public record StoredDocument(
            String storageId,
            String storagePath,
            String originalName,
            String contentType,
            long size,
            boolean external
    ) {
    }

    public record StoredContent(
            Resource resource,
            String fileName,
            String contentType
    ) {
    }

    private static final class NamedDownloadResource extends ByteArrayResource {
        private final String filename;

        private NamedDownloadResource(byte[] byteArray, String filename) {
            super(byteArray);
            this.filename = filename;
        }

        @Override
        public String getFilename() {
            return filename;
        }
    }
}
