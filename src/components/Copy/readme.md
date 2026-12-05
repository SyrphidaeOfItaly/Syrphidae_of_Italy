# Copy buttons

Not global: import them from `@/components/Copy/…`. Both use `useT` (English/Italian) and
turn into a check for about two seconds after copying.

## CopyRefButton.vue

`<CopyRefButton :reference="html" />` — a small pill that copies **one reference** as plain
text: HTML removed, "[in X]" language notes removed, "Available at …" dropped. Label "Copy"
→ "Copied" ("Copia" → "Copiato").

Used in the Nomenclature reference cards and in Nomenclature references.

## CopyAllButton.vue

`<CopyAllButton :items="list" />` — copies **a whole list**, one entry per line (each item
may be HTML or text; tags are stripped). Label "Copy all" → "{n} copied"; optional `label`
prop to change the wording.

Used in the headers of Nomenclature, Nomenclature references and Descendants and synonyms
(there each name is followed by its synonyms, oldest first, as "= Name Author, year").
