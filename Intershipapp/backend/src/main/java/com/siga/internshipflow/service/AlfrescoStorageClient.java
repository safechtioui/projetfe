package com.siga.internshipflow.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;

@Service
public class AlfrescoStorageClient {

    private final boolean enabled;
    private final String baseFolder;
    private final WebClient webClient;

    public AlfrescoStorageClient(@Value("${app.documents.alfresco.enabled:false}") boolean enabled,
                                 @Value("${app.documents.alfresco.url:http://localhost:8083}") String baseUrl,
                                 @Value("${app.documents.alfresco.username:admin}") String username,
                                 @Value("${app.documents.alfresco.password:admin}") String password,
                                 @Value("${app.documents.alfresco.base-folder:InternshipFlow}") String baseFolder,
                                 WebClient.Builder webClientBuilder) {
        this.enabled = enabled;
        this.baseFolder = baseFolder;
        this.webClient = webClientBuilder
                .baseUrl(baseUrl)
                .defaultHeaders(headers -> headers.setBasicAuth(username, password))
                .build();
    }

    public boolean isEnabled() {
        return enabled;
    }

    public RemoteDocument store(Long candidatureId, String documentType, MultipartFile file) {
        if (!enabled) {
            throw new IllegalStateException("Alfresco est desactive");
        }
        try {
            MultipartBodyBuilder builder = new MultipartBodyBuilder();
            builder.part("name", safeFilename(file.getOriginalFilename()));
            builder.part("nodeType", "cm:content");
            builder.part("filedata", new NamedByteArrayResource(file.getBytes(), safeFilename(file.getOriginalFilename())))
                    .header(HttpHeaders.CONTENT_TYPE, file.getContentType() != null ? file.getContentType() : MediaType.APPLICATION_OCTET_STREAM_VALUE);

            String relativePath = baseFolder + "/candidature-" + candidatureId + "/" + documentType;

            @SuppressWarnings("unchecked")
            Map<String, Object> response = webClient.post()
                    .uri(uriBuilder -> uriBuilder
                            .path("/alfresco/api/-default-/public/alfresco/versions/1/nodes/-root-/children")
                            .queryParam("autoRename", "true")
                            .queryParam("relativePath", relativePath)
                            .build())
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .bodyValue(builder.build())
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block();

            Map<String, Object> entry = response != null ? castMap(response.get("entry")) : null;
            if (entry == null) {
                throw new IllegalStateException("Reponse Alfresco invalide");
            }

            String id = stringValue(entry.get("id"));
            String name = stringValue(entry.get("name"));
            String contentUrl = extractLocation(entry, relativePath, name);
            return new RemoteDocument(
                    id,
                    contentUrl,
                    name != null ? name : safeFilename(file.getOriginalFilename()),
                    file.getContentType(),
                    file.getSize()
            );
        } catch (IOException ex) {
            throw new IllegalStateException("Impossible de lire le document pour Alfresco", ex);
        }
    }

    public DownloadedDocument download(String nodeId, String fallbackFilename, String contentType) {
        if (!enabled) {
            throw new IllegalStateException("Alfresco est desactive");
        }
        byte[] bytes = webClient.get()
                .uri("/alfresco/api/-default-/public/alfresco/versions/1/nodes/{id}/content", nodeId)
                .retrieve()
                .bodyToMono(byte[].class)
                .block();

        if (bytes == null) {
            throw new IllegalArgumentException("Document Alfresco introuvable");
        }

        return new DownloadedDocument(
                bytes,
                fallbackFilename,
                contentType
        );
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> castMap(Object value) {
        return value instanceof Map<?, ?> map ? (Map<String, Object>) map : null;
    }

    private String extractLocation(Map<String, Object> entry, String relativePath, String name) {
        Map<String, Object> path = castMap(entry.get("path"));
        if (path != null) {
            String resolved = stringValue(path.get("name"));
            if (resolved != null && !resolved.isBlank()) {
                return resolved + "/" + name;
            }
        }
        return relativePath + "/" + name;
    }

    private String stringValue(Object value) {
        return value != null ? String.valueOf(value) : null;
    }

    private String safeFilename(String filename) {
        String value = (filename == null || filename.isBlank()) ? "document.bin" : filename;
        return value.replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    private static final class NamedByteArrayResource extends ByteArrayResource {
        private final String filename;

        private NamedByteArrayResource(byte[] byteArray, String filename) {
            super(byteArray);
            this.filename = filename;
        }

        @Override
        public String getFilename() {
            return filename;
        }
    }

    public record RemoteDocument(
            String id,
            String location,
            String fileName,
            String contentType,
            long size
    ) {
    }

    public record DownloadedDocument(
            byte[] bytes,
            String fileName,
            String contentType
    ) {
    }
}
