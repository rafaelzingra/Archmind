package com.archmind.estudio;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Arrays;
import javax.imageio.ImageIO;
import tools.jackson.databind.JsonNode;

/**
 * Foto do estudo de volume. A da frente tem o ponto de vista em que a tela abre (ver Volumes.tsx no frontend).
 * A de trás mostra o que um móvel ou parede da frente esconde.
 */
final class ImagemDosVolumes {

    private static final int LARGURA = 1200;
    private static final int ALTURA = 1000;
    /** Desenha maior e reduz, para as bordas ficarem lisas. */
    private static final int ESCALA = 2;

    private static final int L = LARGURA * ESCALA;
    private static final int A = ALTURA * ESCALA;
    private static final int FUNDO = 0xF4F6F5;
    private static final int LINHA = 0x15201C;
    /** Faces de um bloco, pelos cantos: bit 0 = x, bit 1 = y, bit 2 = z. A luz é a de cada lado. */
    private static final int[][] FACES = {{4, 5, 7, 6}, {0, 1, 5, 4}, {1, 3, 7, 5}, {0, 2, 6, 4}, {2, 3, 7, 6}, {0, 1, 3, 2}};
    private static final double[] LUZ = {1, 0.86, 0.74, 0.8, 0.7, 0.6};

    private final int[] cor = new int[L * A];
    private final double[] perto = new double[L * A];
    private double[] centro;
    private double distancia;
    private double[] frente;
    private double[] direita;
    private double[] cima;

    private ImagemDosVolumes() {
        Arrays.fill(cor, FUNDO);
    }

    static byte[] png(JsonNode volumes, boolean deTras) throws IOException {
        ImagemDosVolumes i = new ImagemDosVolumes();
        i.apontar(volumes, deTras);
        for (JsonNode v : volumes) {
            i.bloco(v);
        }
        ByteArrayOutputStream saida = new ByteArrayOutputStream();
        ImageIO.write(i.reduzir(), "png", saida);
        return saida.toByteArray();
    }

    private static double[][] cantos(JsonNode v) {
        double[][] c = new double[8][];
        for (int k = 0; k < 8; k++) {
            c[k] = new double[] {
                v.get("x").asDouble() + ((k & 1) != 0 ? v.get("largura").asDouble() : 0),
                v.get("y").asDouble() + ((k & 2) != 0 ? v.get("profundidade").asDouble() : 0),
                v.get("z").asDouble() + ((k & 4) != 0 ? v.get("altura").asDouble() : 0)
            };
        }
        return c;
    }

    private void apontar(JsonNode volumes, boolean deTras) {
        double[] min = {1e9, 1e9, 1e9};
        double[] max = {-1e9, -1e9, -1e9};
        for (JsonNode v : volumes) {
            for (double[] c : cantos(v)) {
                for (int k = 0; k < 3; k++) {
                    min[k] = Math.min(min[k], c[k]);
                    max[k] = Math.max(max[k], c[k]);
                }
            }
        }
        centro = new double[] {(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2};
        double raio = Math.max(Math.hypot(Math.hypot(max[0] - min[0], max[1] - min[1]), max[2] - min[2]) / 2, 0.5);
        distancia = raio * 3.5;
        // Da frente (y menor), um pouco pela direita e por cima. A outra é do canto oposto
        frente = unitario(deTras ? new double[] {1, -1.3, -0.8} : new double[] {-1, 1.3, -0.8});
        direita = unitario(new double[] {frente[1], -frente[0], 0});
        cima = new double[] {
            direita[1] * frente[2] - direita[2] * frente[1],
            direita[2] * frente[0] - direita[0] * frente[2],
            direita[0] * frente[1] - direita[1] * frente[0]
        };
    }

    private static double[] unitario(double[] v) {
        double n = Math.sqrt(escalar(v, v));
        return new double[] {v[0] / n, v[1] / n, v[2] / n};
    }

    private static double escalar(double[] a, double[] b) {
        return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    }

    /** Ponto na imagem e 1/profundidade, que varia em linha reta na tela. */
    private double[] projetar(double[] p) {
        double[] d = {p[0] - centro[0], p[1] - centro[1], p[2] - centro[2]};
        double fundo = escalar(d, frente) + distancia;
        double foco = A / 2.0 / Math.tan(Math.toRadians(17.5));
        return new double[] {
            L / 2.0 + escalar(d, direita) / fundo * foco, A / 2.0 - escalar(d, cima) / fundo * foco, 1 / fundo
        };
    }

    private void bloco(JsonNode v) {
        double[][] c = cantos(v);
        double[][] p = new double[8][];
        for (int k = 0; k < 8; k++) {
            p[k] = projetar(c[k]);
        }
        int base = Integer.parseInt(v.get("cor").asString().substring(1), 16);
        for (int f = 0; f < FACES.length; f++) {
            int[] q = FACES[f];
            int tom = clarear(base, LUZ[f]);
            triangulo(p[q[0]], p[q[1]], p[q[2]], tom);
            triangulo(p[q[0]], p[q[2]], p[q[3]], tom);
            for (int k = 0; k < 4; k++) {
                linha(p[q[k]], p[q[(k + 1) % 4]]);
            }
        }
    }

    private static int clarear(int cor, double luz) {
        int r = (int) ((cor >> 16 & 255) * luz);
        int g = (int) ((cor >> 8 & 255) * luz);
        int b = (int) ((cor & 255) * luz);
        return r << 16 | g << 8 | b;
    }

    private void triangulo(double[] a, double[] b, double[] c, int tom) {
        double area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
        if (Math.abs(area) < 1e-9) {
            return;
        }
        int x0 = (int) Math.max(0, Math.floor(Math.min(a[0], Math.min(b[0], c[0]))));
        int x1 = (int) Math.min(L - 1, Math.ceil(Math.max(a[0], Math.max(b[0], c[0]))));
        int y0 = (int) Math.max(0, Math.floor(Math.min(a[1], Math.min(b[1], c[1]))));
        int y1 = (int) Math.min(A - 1, Math.ceil(Math.max(a[1], Math.max(b[1], c[1]))));
        for (int y = y0; y <= y1; y++) {
            for (int x = x0; x <= x1; x++) {
                double u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / area;
                double w = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / area;
                if (u >= 0 && w >= 0 && u + w <= 1) {
                    ponto(x, y, a[2] + u * (b[2] - a[2]) + w * (c[2] - a[2]), tom);
                }
            }
        }
    }

    private void linha(double[] a, double[] b) {
        int passos = (int) Math.min(20_000, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])))) + 1;
        for (int i = 0; i <= passos; i++) {
            double t = (double) i / passos;
            int x = (int) Math.round(a[0] + t * (b[0] - a[0]));
            int y = (int) Math.round(a[1] + t * (b[1] - a[1]));
            // Um pouco à frente da face, para a borda não sumir dentro dela
            double z = (a[2] + t * (b[2] - a[2])) * 1.002;
            for (int k = 0; k < 9; k++) {
                int px = x + k % 3 - 1;
                int py = y + k / 3 - 1;
                if (px >= 0 && px < L && py >= 0 && py < A) {
                    ponto(px, py, z, LINHA);
                }
            }
        }
    }

    private void ponto(int x, int y, double z, int tom) {
        int i = y * L + x;
        if (z > perto[i]) {
            perto[i] = z;
            cor[i] = tom;
        }
    }

    private BufferedImage reduzir() {
        BufferedImage img = new BufferedImage(LARGURA, ALTURA, BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < ALTURA; y++) {
            for (int x = 0; x < LARGURA; x++) {
                int r = 0;
                int g = 0;
                int b = 0;
                for (int k = 0; k < ESCALA * ESCALA; k++) {
                    int c = cor[(y * ESCALA + k / ESCALA) * L + x * ESCALA + k % ESCALA];
                    r += c >> 16 & 255;
                    g += c >> 8 & 255;
                    b += c & 255;
                }
                int n = ESCALA * ESCALA;
                img.setRGB(x, y, r / n << 16 | g / n << 8 | b / n);
            }
        }
        return img;
    }
}
