package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestGlossaryAPI(t *testing.T) {
	h := glossaryHandler()
	get := func(path string) *httptest.ResponseRecorder {
		w := httptest.NewRecorder()
		h.ServeHTTP(w, httptest.NewRequest("GET", path, nil))
		return w
	}
	var terms []struct {
		ID        string
		Group     string
		SourceIDs []string
	}
	collection := get("/api/v1/terms.json")
	if collection.Code != 200 || json.Unmarshal(collection.Body.Bytes(), &terms) != nil || len(terms) == 0 {
		t.Fatal("invalid collection")
	}
	for _, term := range terms {
		res := get("/api/v1/terms/" + term.ID + ".json")
		if res.Code != 200 || !strings.HasPrefix(res.Header().Get("Content-Type"), "application/json") {
			t.Fatalf("invalid card %s", term.ID)
		}
		var card struct{ ID string }
		if json.Unmarshal(res.Body.Bytes(), &card) != nil || card.ID != term.ID {
			t.Fatalf("card id mismatch: %s", term.ID)
		}
	}
	paths := []string{"/", "/app.js", "/style.css", "/theme.css", "/appearance.js", "/layout.js", "/graph.js", "/astryx/system.css", "/astryx/controls.js", "/fonts/InterVariable.woff2", "/method.html", "/mindmap.svg", "/api/v1/graph.json", "/api/v1/groups.json", "/api/v1/sources.json", "/api/v1/health.json"}
	for _, p := range paths {
		if get(p).Code != http.StatusOK {
			t.Error(p)
		}
	}
	var groups []struct{ ID string }
	if json.Unmarshal(get("/api/v1/groups.json").Body.Bytes(), &groups) != nil {
		t.Fatal("invalid groups")
	}
	count := 0
	for _, group := range groups {
		var members []struct{ Group string }
		res := get("/api/v1/groups/" + group.ID + ".json")
		if res.Code != 200 || json.Unmarshal(res.Body.Bytes(), &members) != nil || len(members) == 0 {
			t.Fatal(group.ID)
		}
		for _, m := range members {
			if m.Group != group.ID {
				t.Error(group.ID, "mismatched group")
			}
		}
		count += len(members)
	}
	if count != len(terms) {
		t.Fatal("group count mismatch")
	}
	for _, test := range []struct {
		method, path string
		code         int
	}{{"GET", "/api/v1/terms/unknown-term-id.json", 404}, {"GET", "/../data/catalogue.json", 404}, {"POST", "/api/v1/terms.json", 405}, {"HEAD", "/api/v1/terms/wer.json", 200}} {
		w := httptest.NewRecorder()
		h.ServeHTTP(w, httptest.NewRequest(test.method, test.path, nil))
		if w.Code != test.code {
			t.Error(test, w.Code)
		}
		if test.method == "HEAD" && w.Body.Len() != 0 {
			t.Error("HEAD sent body")
		}
	}
}
