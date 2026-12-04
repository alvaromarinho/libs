# Pendências

Implementações e correções decididas para depois. O Claude relembra esta lista no início de cada sessão; item resolvido sai daqui.

## Indicadores do carrossel do modal sem nome

- **Registrado:** 03/dez/2026
- **Onde:** ng-bs-modal-service (`ng-bs-modal-service.component.html`, botões de `.carousel-indicators`)
- **Tipo:** correção
- **Risco:** os botões não têm texto nem `aria-label`. Leitor de tela anuncia só "botão".
- **Correção proposta:** `[attr.aria-label]` com o nome da imagem e a posição.
- **Primeiro passo:** teste no spec do carrossel.
