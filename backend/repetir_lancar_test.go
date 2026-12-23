package main

import (
	"fmt"
	"strings"
	"testing"
)

// Repetir unificado no Lancar (.ai/specs/repetir-lancar/spec.md): S1 (aviso so em lancamento previsto) e S2 (o aviso da recorrencia vai para a
// primeira copia, mesmo que o original seja de hoje). O relogio padrao dos testes e 05/02/2026.

const (
	dataFuturaRL = "2026-03-10T10:00:00.000Z"
	dataHojeRL   = "2026-02-05T10:00:00.000Z"
	dataOntemRL  = "2026-02-04T10:00:00.000Z"
	avisoRL      = `{"dias":[30,1],"insistir":true}`
)

func corpoRL(descricao, data, extra string) string {
	return fmt.Sprintf(`{"dataEvento":"%s","valor":50,"tipo":"saida","status":"PAGO","banco":"ITAU","descricao":"%s"%s}`, data, descricao, extra)
}

// RL-T1: a data decide no servidor. Futuro guarda o aviso e o item; hoje e ontem respondem 201 sem aviso e sem item.
func TestRepetirLancarAvisoSoEmPrevisto(t *testing.T) {
	for _, c := range []struct {
		nome, data string
		guarda     bool
	}{{"futuro", dataFuturaRL, true}, {"hoje", dataHojeRL, false}, {"ontem", dataOntemRL, false}} {
		t.Run(c.nome, func(t *testing.T) {
			f := cenario(t)
			cod, d := chamar(t, "own", "POST", "spaces/s1/tx", nil, corpoRL("RL1", c.data, `,"aviso":`+avisoRL))
			esperar(t, "criar", cod, 201)
			item := f.ler(t, pkAvisosAtivos, "s1#"+d["id"].(string))
			if c.guarda {
				if d["aviso"] == nil || item == nil {
					t.Fatalf("futuro deveria guardar o aviso e o item: %v / %v", d["aviso"], item)
				}
				return
			}
			if d["aviso"] != nil || item != nil {
				t.Fatalf("sem data futura nao ha aviso: resposta %v, item %v", d["aviso"], item)
			}
			l := copiasDe(t, f, "RL1", true)
			if len(l) != 1 || l[0]["aviso"] != nil {
				t.Errorf("o lancamento gravado nao pode levar aviso: %v", l)
			}
		})
	}
}

// RL-T2 e RL-T4: recorrente de hoje. O original fica sem aviso; a primeira copia leva o aviso do corpo, ou nenhum se nao veio.
func TestRepetirLancarRecorrenteDeHoje(t *testing.T) {
	f := cenario(t)
	cod, d := chamar(t, "own", "POST", "spaces/s1/tx", nil, corpoRL("RL2", dataHojeRL, `,"recorrente":{"intervalo":1},"aviso":`+avisoRL))
	esperar(t, "criar", cod, 201)
	if d["aviso"] != nil || f.ler(t, pkAvisosAtivos, "s1#"+d["id"].(string)) != nil {
		t.Error("o original de hoje nao guarda aviso nem item")
	}
	l := copiasDe(t, f, "RL2", true)
	if len(l) != 2 {
		t.Fatalf("esperava o original e a primeira copia, veio %d", len(l))
	}
	av, _ := l[1]["aviso"].(map[string]any)
	if av == nil || av["insistir"] != true || len(av["dias"].([]any)) != 2 || av["dias"].([]any)[0] != 30.0 {
		t.Fatalf("a copia deveria levar o aviso do corpo: %v", l[1]["aviso"])
	}
	if f.ler(t, pkAvisosAtivos, "s1#"+l[1]["id"].(string)) == nil {
		t.Error("o aviso da copia deveria estar no AVISOS#ATIVOS")
	}

	for nome, extra := range map[string]string{"sem aviso no corpo": ``, "aviso null": `,"aviso":null`} {
		cod, _ = chamar(t, "own", "POST", "spaces/s1/tx", nil, corpoRL("RL4", dataHojeRL, `,"recorrente":{"intervalo":1}`+extra))
		esperar(t, nome, cod, 201)
	}
	for _, x := range copiasDe(t, f, "RL4", true) {
		if x["aviso"] != nil {
			t.Errorf("a copia deveria sair sem aviso: %v", x["aviso"])
		}
	}
}

// RL-T3: recorrente de data futura. O original e a copia levam o aviso; sem aviso nenhum dos dois leva.
func TestRepetirLancarRecorrenteFuturo(t *testing.T) {
	f := cenario(t)
	cod, _ := chamar(t, "own", "POST", "spaces/s1/tx", nil, corpoRL("RL3", dataFuturaRL, `,"recorrente":{"intervalo":1},"aviso":`+avisoRL))
	esperar(t, "criar com aviso", cod, 201)
	l := copiasDe(t, f, "RL3", true)
	if len(l) != 2 || l[0]["aviso"] == nil || l[1]["aviso"] == nil {
		t.Fatalf("original e copia deveriam levar o aviso: %v", l)
	}
	cod, _ = chamar(t, "own", "POST", "spaces/s1/tx", nil, corpoRL("RL3b", dataFuturaRL, `,"recorrente":{"intervalo":1}`))
	esperar(t, "criar sem aviso", cod, 201)
	for _, x := range copiasDe(t, f, "RL3b", true) {
		if x["aviso"] != nil {
			t.Errorf("sem aviso pedido nenhum leva: %v", x["aviso"])
		}
	}
}

// RL-T5: aviso invalido continua 400, antes de qualquer gravacao, com e sem recorrente e em qualquer data.
func TestRepetirLancarAvisoInvalido(t *testing.T) {
	f := cenario(t)
	ruins := []string{`{"dias":[31],"insistir":false}`, `{"dias":[1,2,3,4,5,6,7],"insistir":false}`, `{"dias":[],"insistir":false}`}
	for _, data := range []string{dataHojeRL, dataFuturaRL} {
		for _, rec := range []string{``, `,"recorrente":{"intervalo":1}`} {
			for _, a := range ruins {
				cod, _ := chamar(t, "own", "POST", "spaces/s1/tx", nil, corpoRL("RL5", data, rec+`,"aviso":`+a))
				esperar(t, "aviso invalido "+a+rec+data, cod, 400)
			}
		}
	}
	if n := len(copiasDe(t, f, "RL5", false)); n != 0 {
		t.Errorf("com aviso invalido nada deveria ser gravado: %d", n)
	}
	if strings.Contains(fmt.Sprint(f.itens), "recorrencia#") {
		t.Error("nenhuma recorrencia deveria ter sido aberta")
	}
}
