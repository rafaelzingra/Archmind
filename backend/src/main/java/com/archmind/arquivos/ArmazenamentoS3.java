package com.archmind.arquivos;

import jakarta.annotation.PostConstruct;
import java.io.InputStream;
import java.net.URI;
import java.time.Duration;
import java.util.function.Supplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.checksums.RequestChecksumCalculation;
import software.amazon.awssdk.core.checksums.ResponseChecksumValidation;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.model.BucketAlreadyExistsException;
import software.amazon.awssdk.services.s3.model.BucketAlreadyOwnedByYouException;
import software.amazon.awssdk.services.s3.model.CreateBucketRequest;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

@Component
public class ArmazenamentoS3 implements Armazenamento {

    private static final Logger LOG = LoggerFactory.getLogger(ArmazenamentoS3.class);

    private final S3Client cliente;
    private final S3Presigner assinador;
    private final String bucket;
    private final boolean criarNaSubida;
    private volatile boolean bucketPronto;

    public ArmazenamentoS3(
            @Value("${archmind.s3.endpoint}") String endpoint,
            @Value("${archmind.s3.public-url}") String urlPublica,
            @Value("${archmind.s3.bucket}") String bucket,
            @Value("${archmind.s3.access-key}") String chave,
            @Value("${archmind.s3.secret-key}") String segredo,
            @Value("${archmind.s3.region}") String regiao,
            @Value("${archmind.s3.criar-bucket-na-subida:true}") boolean criarNaSubida) {
        var credenciais = StaticCredentialsProvider.create(AwsBasicCredentials.create(chave, segredo));
        var config = S3Configuration.builder()
                .pathStyleAccessEnabled(true)
                .chunkedEncodingEnabled(false)
                .build();
        this.cliente = S3Client.builder()
                .endpointOverride(URI.create(endpoint))
                .credentialsProvider(credenciais)
                .region(Region.of(regiao))
                .serviceConfiguration(config)
                .requestChecksumCalculation(RequestChecksumCalculation.WHEN_REQUIRED)
                .responseChecksumValidation(ResponseChecksumValidation.WHEN_REQUIRED)
                .build();
        this.assinador = S3Presigner.builder()
                .endpointOverride(URI.create(urlPublica))
                .credentialsProvider(credenciais)
                .region(Region.of(regiao))
                .serviceConfiguration(config)
                .build();
        this.bucket = bucket;
        this.criarNaSubida = criarNaSubida;
    }

    @PostConstruct
    void aoSubir() {
        if (criarNaSubida) {
            try {
                garantirBucket();
            } catch (RuntimeException e) {
                LOG.warn("Não foi possível criar o bucket agora; tenta de novo no primeiro envio: {}", e.toString());
            }
        }
    }

    void garantirBucket() {
        if (bucketPronto) {
            return;
        }
        try {
            cliente.createBucket(CreateBucketRequest.builder().bucket(bucket).build());
        } catch (BucketAlreadyOwnedByYouException | BucketAlreadyExistsException e) {
            // já existe
        }
        bucketPronto = true;
    }

    @Override
    public void gravar(
            String chave, Supplier<InputStream> conteudo, long tamanho, String contentType, String contentDisposition) {
        garantirBucket();
        cliente.putObject(
                PutObjectRequest.builder()
                        .bucket(bucket)
                        .key(chave)
                        .contentType(contentType)
                        .contentDisposition(contentDisposition)
                        .build(),
                RequestBody.fromContentProvider(conteudo::get, tamanho, contentType));
    }

    @Override
    public void apagar(String chave) {
        cliente.deleteObject(
                DeleteObjectRequest.builder().bucket(bucket).key(chave).build());
    }

    @Override
    public InputStream ler(String chave) {
        return cliente.getObject(
                GetObjectRequest.builder().bucket(bucket).key(chave).build());
    }

    @Override
    public String linkDeLeitura(String chave, Duration validade, String contentType, String contentDisposition) {
        var get = GetObjectRequest.builder()
                .bucket(bucket)
                .key(chave)
                .responseContentType(contentType)
                .responseContentDisposition(contentDisposition)
                .build();
        return assinador
                .presignGetObject(GetObjectPresignRequest.builder()
                        .signatureDuration(validade)
                        .getObjectRequest(get)
                        .build())
                .url()
                .toString();
    }
}
