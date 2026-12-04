# Lista de bloqueio local

O arquivo `blocked-passwords.sha256` contém 329 impressões digitais SHA-256.
A fonte é a lista pública agregada de senhas comuns e comprometidas do NCSC,
distribuída pelo [SecLists](https://github.com/danielmiessler/SecLists/blob/7a5ba4399ce9ab6a41a87aff18faf8c44b2fc795/Passwords/Common-Credentials/100k-most-used-passwords-NCSC.txt).
O [aviso MIT do SecLists](LICENSE-SecLists) acompanha o derivado.

Revisão de origem `7a5ba4399ce9ab6a41a87aff18faf8c44b2fc795`.
SHA-256 da fonte `c2e5696882c603b76bb67a47ee970897e5a76fc4c3f5547abe3d0ca340c576e0`.
A derivação lê a fonte em UTF-8, aplica NFC, remove espaços das extremidades,
converte para minúsculas, deduplica, filtra entre 15 e 128 pontos de código e
ordena as impressões digitais. O catálogo tem uma impressão digital por linha,
sem contas ou texto original. A API aplica a comparação local à senha inteira
no provisionamento. O armazenamento da credencial mantém os espaços originais
e usa Argon2id com sal individual.
