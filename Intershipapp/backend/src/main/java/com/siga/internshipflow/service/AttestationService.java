package com.siga.internshipflow.service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.siga.internshipflow.dto.AttestationRequest;
import com.siga.internshipflow.model.Attestation;
import com.siga.internshipflow.model.Stage;
import com.siga.internshipflow.repository.AttestationRepository;
import com.siga.internshipflow.repository.StageRepository;

import net.sf.jasperreports.engine.JREmptyDataSource;
import net.sf.jasperreports.engine.JRException;
import net.sf.jasperreports.engine.JasperCompileManager;
import net.sf.jasperreports.engine.JasperExportManager;
import net.sf.jasperreports.engine.JasperFillManager;
import net.sf.jasperreports.engine.JasperPrint;
import net.sf.jasperreports.engine.JasperReport;
import net.sf.jasperreports.engine.design.JRDesignBand;
import net.sf.jasperreports.engine.design.JRDesignExpression;
import net.sf.jasperreports.engine.design.JRDesignParameter;
import net.sf.jasperreports.engine.design.JRDesignSection;
import net.sf.jasperreports.engine.design.JRDesignTextField;
import net.sf.jasperreports.engine.design.JasperDesign;
import net.sf.jasperreports.engine.type.HorizontalTextAlignEnum;
import net.sf.jasperreports.engine.type.ModeEnum;
import net.sf.jasperreports.engine.type.TextAdjustEnum;
import net.sf.jasperreports.engine.type.VerticalTextAlignEnum;

@Service
@Transactional
public class AttestationService {

    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter DATE_TIME_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final Path STORAGE_DIR = Path.of("generated", "attestations");

    private final AttestationRepository attestationRepository;
    private final StageRepository stageRepository;

    public AttestationService(AttestationRepository attestationRepository, StageRepository stageRepository) {
        this.attestationRepository = attestationRepository;
        this.stageRepository = stageRepository;
    }

    public Attestation generate(AttestationRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Requete attestation invalide");
        }
        Objects.requireNonNull(request.stageId(), "Identifiant de stage manquant");
        Objects.requireNonNull(request.type(), "Type d'attestation manquant");
        Stage stage = stageRepository.findById(request.stageId())
                .orElseThrow(() -> new IllegalArgumentException("Stage introuvable"));

        Attestation.TypeAttestation type = request.type();
        attestationRepository.findByStage_IdAndType(stage.getId(), type)
                .ifPresent(a -> {
                    throw new IllegalStateException("Attestation deja generee pour ce stage et type");
                });

        Attestation attestation = new Attestation();
        attestation.setStage(stage);
        attestation.setType(type);
        attestation.setDateGeneration(LocalDateTime.now(ZoneId.systemDefault()));
        Attestation saved = attestationRepository.save(attestation);

        writePdf(saved);
        saved.setPdfPath("/api/attestations/" + saved.getId() + "/pdf");
        return attestationRepository.save(saved);
    }

    @Transactional(readOnly = true)
    public List<Attestation> findAll() {
        return attestationRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Optional<Attestation> findByStageAndType(Long stageId, Attestation.TypeAttestation type) {
        if (stageId == null) {
            throw new IllegalArgumentException("Identifiant de stage manquant");
        }
        if (type == null) {
            throw new IllegalArgumentException("Type d'attestation manquant");
        }
        return attestationRepository.findByStage_IdAndType(stageId, type);
    }

    @Transactional(readOnly = true)
    public Resource loadPdf(Long attestationId) {
        Attestation attestation = attestationRepository.findById(attestationId)
                .orElseThrow(() -> new IllegalArgumentException("Attestation introuvable"));

        Path pdfPath = resolvePdfPath(attestation);
        if (!Files.exists(pdfPath)) {
            throw new IllegalArgumentException("Fichier PDF introuvable pour cette attestation");
        }

        try {
            return new ByteArrayResource(Files.readAllBytes(pdfPath));
        } catch (IOException e) {
            throw new IllegalStateException("Impossible de lire le PDF genere", e);
        }
    }

    public String filename(Long attestationId) {
        Attestation attestation = attestationRepository.findById(attestationId)
                .orElseThrow(() -> new IllegalArgumentException("Attestation introuvable"));
        return buildFilename(attestation);
    }

    private Path writePdf(Attestation attestation) {
        try {
            Files.createDirectories(STORAGE_DIR);

            JasperReport report = JasperCompileManager.compileReport(buildReportDesign());
            Map<String, Object> params = buildReportParams(attestation);
            JasperPrint print = JasperFillManager.fillReport(report, params, new JREmptyDataSource(1));

            Path file = resolvePdfPath(attestation);
            try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                JasperExportManager.exportReportToPdfStream(print, out);
                Files.write(file, out.toByteArray());
            }
            return file;
        } catch (JRException | IOException e) {
            throw new IllegalStateException("Impossible de generer le PDF d'attestation", e);
        }
    }

    private JasperDesign buildReportDesign() throws JRException {
        JasperDesign design = new JasperDesign();
        design.setName("attestation");
        design.setPageWidth(595);
        design.setPageHeight(842);
        design.setColumnWidth(515);
        design.setLeftMargin(40);
        design.setRightMargin(40);
        design.setTopMargin(40);
        design.setBottomMargin(40);

        addParameter(design, "TITLE");
        addParameter(design, "STUDENT_NAME");
        addParameter(design, "SCHOOL");
        addParameter(design, "LEVEL");
        addParameter(design, "SUBJECT");
        addParameter(design, "SUPERVISOR");
        addParameter(design, "PERIOD");
        addParameter(design, "GENERATED_AT");
        addParameter(design, "BODY");

        JRDesignBand titleBand = new JRDesignBand();
        titleBand.setHeight(220);
        titleBand.addElement(textElement(0, 0, 515, 30, "InternshipFlow", 24f, HorizontalTextAlignEnum.CENTER));
        titleBand.addElement(textElement(0, 52, 515, 34, "$P{TITLE}", 20f, HorizontalTextAlignEnum.CENTER));
        titleBand.addElement(textElement(40, 110, 435, 90, "$P{BODY}", 13f, HorizontalTextAlignEnum.JUSTIFIED));
        design.setTitle(titleBand);

        JRDesignBand detailBand = new JRDesignBand();
        detailBand.setHeight(250);
        detailBand.addElement(labelValueElement(0, 0, "Etudiant", "$P{STUDENT_NAME}"));
        detailBand.addElement(labelValueElement(0, 36, "Ecole", "$P{SCHOOL}"));
        detailBand.addElement(labelValueElement(0, 72, "Niveau", "$P{LEVEL}"));
        detailBand.addElement(labelValueElement(0, 108, "Sujet", "$P{SUBJECT}"));
        detailBand.addElement(labelValueElement(0, 156, "Superviseur", "$P{SUPERVISOR}"));
        detailBand.addElement(labelValueElement(0, 192, "Periode", "$P{PERIOD}"));
        ((JRDesignSection) design.getDetailSection()).addBand(detailBand);

        JRDesignBand footerBand = new JRDesignBand();
        footerBand.setHeight(90);
        footerBand.addElement(textElement(0, 0, 515, 20, "Document genere automatiquement", 11f, HorizontalTextAlignEnum.CENTER));
        footerBand.addElement(textElement(0, 24, 515, 20, "$P{GENERATED_AT}", 10f, HorizontalTextAlignEnum.CENTER));
        footerBand.addElement(textElement(0, 52, 515, 20, "Signature RH", 12f, HorizontalTextAlignEnum.RIGHT));
        design.setPageFooter(footerBand);

        return design;
    }

    private JRDesignTextField labelValueElement(int x, int y, String label, String expression) {
        JRDesignTextField field = new JRDesignTextField();
        field.setX(x);
        field.setY(y);
        field.setWidth(515);
        field.setHeight(30);
        field.setTextAdjust(TextAdjustEnum.STRETCH_HEIGHT);
        field.setMode(ModeEnum.OPAQUE);
        field.setBackcolor(new Color(248, 250, 252));
        field.setForecolor(new Color(15, 23, 42));
        field.setHorizontalTextAlign(HorizontalTextAlignEnum.LEFT);
        field.setVerticalTextAlign(VerticalTextAlignEnum.MIDDLE);
        field.setFontSize(12f);
        field.setExpression(new JRDesignExpression("\"" + label + " : \" + " + expression));
        return field;
    }

    private JRDesignTextField textElement(int x, int y, int width, int height, String expression,
                                          float fontSize, HorizontalTextAlignEnum align) {
        JRDesignTextField field = new JRDesignTextField();
        field.setX(x);
        field.setY(y);
        field.setWidth(width);
        field.setHeight(height);
        field.setTextAdjust(TextAdjustEnum.STRETCH_HEIGHT);
        field.setHorizontalTextAlign(align);
        field.setVerticalTextAlign(VerticalTextAlignEnum.MIDDLE);
        field.setFontSize(fontSize);
        field.setExpression(new JRDesignExpression(
                expression.startsWith("$P{") ? expression : "\"" + expression + "\""
        ));
        return field;
    }

    private void addParameter(JasperDesign design, String name) throws JRException {
        JRDesignParameter parameter = new JRDesignParameter();
        parameter.setName(name);
        parameter.setValueClass(String.class);
        design.addParameter(parameter);
    }

    private Map<String, Object> buildReportParams(Attestation attestation) {
        Stage stage = attestation.getStage();
        String studentName = stage.getCandidature().getEtudiant().getPrenom() + " " + stage.getCandidature().getEtudiant().getNom();
        String period = formatDate(stage.getDateDebut()) + " - " + formatDate(stage.getDateFin());

        Map<String, Object> params = new HashMap<>();
        params.put("TITLE", titleFor(attestation.getType()));
        params.put("STUDENT_NAME", studentName);
        params.put("SCHOOL", stage.getCandidature().getEtudiant().getEcole());
        params.put("LEVEL", stage.getCandidature().getEtudiant().getNiveau());
        params.put("SUBJECT", nullSafe(stage.getSujet(), stage.getCandidature().getSujetPFE()));
        params.put("SUPERVISOR", nullSafe(stage.getSuperviseurNom(), "Non renseigne"));
        params.put("PERIOD", period);
        params.put("GENERATED_AT", "Genere le " + DATE_TIME_FORMAT.format(attestation.getDateGeneration()));
        params.put("BODY", bodyFor(attestation, studentName, period));
        return params;
    }

    private String titleFor(Attestation.TypeAttestation type) {
        return switch (type) {
            case STAGE -> "Attestation de stage";
            case PRESENCE -> "Attestation de presence";
            case REUSSITE -> "Attestation de reussite";
        };
    }

    private String bodyFor(Attestation attestation, String studentName, String period) {
        return switch (attestation.getType()) {
            case STAGE -> "Nous attestons que " + studentName +
                    " a effectue son stage de fin d'etudes durant la periode " + period +
                    " au sein de notre organisation.";
            case PRESENCE -> "Nous attestons la presence effective de " + studentName +
                    " sur la periode " + period + " dans le cadre de son stage.";
            case REUSSITE -> "Nous attestons que " + studentName +
                    " a mene a bien son stage avec succes sur la periode " + period + ".";
        };
    }

    private Path resolvePdfPath(Attestation attestation) {
        return STORAGE_DIR.resolve(buildFilename(attestation));
    }

    private String buildFilename(Attestation attestation) {
        return "attestation-" + attestation.getStage().getId() + "-" + attestation.getType().name().toLowerCase() + ".pdf";
    }

    private String formatDate(java.time.LocalDate date) {
        return date != null ? DATE_FORMAT.format(date) : "-";
    }

    private String nullSafe(String value, String fallback) {
        return value != null && !value.isBlank() ? value : fallback;
    }
}
