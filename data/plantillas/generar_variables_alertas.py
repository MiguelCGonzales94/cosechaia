from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

wb = Workbook()

# ============================================================
# Estilos comunes
# ============================================================
FONT_NAME = "Arial"

header_fill = PatternFill("solid", start_color="1F4E78")
header_font = Font(name=FONT_NAME, bold=True, color="FFFFFF", size=11)
header_align = Alignment(horizontal="center", vertical="center", wrap_text=True)

subheader_fill = PatternFill("solid", start_color="D9E1F2")
subheader_font = Font(name=FONT_NAME, bold=True, color="1F4E78", size=11)

row_fill_alt = PatternFill("solid", start_color="F2F2F2")
critical_fill = PatternFill("solid", start_color="FFF2CC")

body_font = Font(name=FONT_NAME, size=10)
body_align = Alignment(horizontal="left", vertical="top", wrap_text=True)
center_align = Alignment(horizontal="center", vertical="center", wrap_text=True)

thin = Side(border_style="thin", color="BFBFBF")
border = Border(left=thin, right=thin, top=thin, bottom=thin)

# ============================================================
# Hoja 1 — Variables necesarias por diccionario
# ============================================================
ws1 = wb.active
ws1.title = "Variables por diccionario"

titulo1 = "CosechaIA — Variables necesarias para generar alertas por departamento / provincia / distrito"
ws1.merge_cells("A1:G1")
ws1["A1"] = titulo1
ws1["A1"].font = Font(name=FONT_NAME, bold=True, size=14, color="1F4E78")
ws1["A1"].alignment = Alignment(horizontal="center", vertical="center")
ws1.row_dimensions[1].height = 28

ws1.merge_cells("A2:G2")
ws1["A2"] = "Ruta base: C:\\Users\\Miguel\\Documents\\Proyectos\\cosechaia\\data\\Informacion publica\\"
ws1["A2"].font = Font(name=FONT_NAME, italic=True, size=10, color="595959")
ws1["A2"].alignment = Alignment(horizontal="center", vertical="center")
ws1.row_dimensions[2].height = 18

headers1 = ["#", "Diccionario", "Año", "Ubicación", "Estado", "N° variables a extraer", "Variables necesarias"]
for col, h in enumerate(headers1, 1):
    c = ws1.cell(row=4, column=col, value=h)
    c.font = header_font
    c.fill = header_fill
    c.alignment = header_align
    c.border = border
ws1.row_dimensions[4].height = 32

data1 = [
    (1, "Diccionario_Datos_01_Cap100.pdf", "2019", "701-Modulo1529\\",
     "Válido y completo", 20,
     "ANIO, CCDD, NOMBREDD, CCPP, NOMBREPV, CCDI, NOMBREDI, CONGLOMERADO, NSELUA, UA, FACTOR, CODIGO, RESFIN, P104_SUP_ha, P105_DIST_COD, P105_SUP_ha, P224A, P224G_2 (exceso lluvias), P224G_5 (plagas), P224G_6 (falta de agua)"),
    (2, "Diccionario_Datos_01_Cap100.pdf", "2022", "844-Modulo1737\\",
     "Válido y completo", 20,
     "ANIO, CCDD, NOMBREDD, CCPP, NOMBREPV, CCDI, NOMBREDI, CONGLOMERADO, NSELUA, UA, FACTOR, CODIGO, RESFIN, P104_SUP_ha, P105_DIST_COD, P105_SUP_ha, P224A, P224G_2 (exceso lluvias), P224G_5 (plagas), P224G_6 (falta de agua)"),
    (3, "Diccionario_Datos_02_Cap200ab.pdf", "2019", "701-Modulo1530\\",
     "Válido y completo", 25,
     "ANIO, CCDD, NOMBREDD, CCPP, NOMBREPV, CCDI, NOMBREDI, CONGLOMERADO, NSELUA, UA, FACTOR, P204_COD, P204_TIPO, P206_INI_MES, P206_INI_ANIO, P207_FIN_MES, P207_FIN_ANIO, P209_MES, P209_ANIO, P210_SUP_1, P210_SUP_2, P212 (procedencia agua), P213 (sistema riego), P217_SUP_ha, P216_1 (huaycos), P216_2 (inundaciones)"),
    (4, "Diccionario_Datos_02_Cap200ab.pdf", "2022", "844-Modulo1738\\",
     "Válido y completo", 31,
     "ANIO, CCDD, NOMBREDD, CCPP, NOMBREPV, CCDI, NOMBREDI, CONGLOMERADO, NSELUA, UA, FACTOR, P204_COD, P204_TIPO, P206_INI_MES, P206_INI_ANIO, P207_FIN_MES, P207_FIN_ANIO, P209_MES, P209_ANIO, P210_SUP_1, P210_SUP_2, P212, P213, P217_SUP_ha, P223A (¿producción afectada?), P223B_1 (sequía), P223B_2 (bajas temp.), P223B_3 (heladas), P223B_4 (granizadas), P223B_5 (friaje), P223B_6 (lluvias destiempo), P223B_7 (plagas)"),
    (5, "Diccionario_Datos_04_Cap200b_1.pdf", "2019", "701-Modulo1532\\",
     "Válido y completo", 25,
     "ANIO, CCDD, NOMBREDD, CCPP, NOMBREPV, CCDI, NOMBREDI, CONGLOMERADO, NSELUA, UA, FACTOR, P224A_N, P224B_COD, P224C_MES, P224C_ANIO, P224D_SUP_1, P224D_SUP_2, P224E_1 (huaycos), P224E_2 (inundaciones), P224E_3 (plagas), P224E_4 (heladas), P224E_5 (granizada), P224E_6 (sequía), P224F_MES, P224F_ANIO"),
    (6, "Diccionario_Datos_04_Cap200b_1.pdf", "2022", "844-Modulo1740\\",
     "Incompleto — sin fechas P224C / P224F", 20,
     "ANIO, CCDD, NOMBREDD, CCPP, NOMBREPV, CCDI, NOMBREDI, CONGLOMERADO, NSELUA, UA, FACTOR, P224A_N, P224B_COD, P224D_SUP_1, P224D_SUP_2, P224E_1, P224E_2, P224E_3, P224E_4, P224E_5, P224E_6 (no incluye fechas P224C / P224F)"),
    (7, "Diccionario_Datos_07_Cap200e.pdf", "2022", "844-Modulo1743\\",
     "Válido y completo", 15,
     "ANIO, CCDD, NOMBREDD, CCPP, NOMBREPV, CCDI, NOMBREDI, CONGLOMERADO, NSELUA, UA, FACTOR, P234_COD, P236 (usó abono), P238 (usó fertilizantes), P240 (usó plaguicidas)"),
    (8, "Diccionario_Datos_08_Cap200e.pdf", "2019", "701-Modulo1536\\",
     "Válido y completo", 15,
     "ANIO, CCDD, NOMBREDD, CCPP, NOMBREPV, CCDI, NOMBREDI, CONGLOMERADO, NSELUA, UA, FACTOR, P234_COD, P236, P238, P240"),
]

for i, row in enumerate(data1, start=5):
    fill = row_fill_alt if (i % 2 == 1) else None
    for col, val in enumerate(row, 1):
        c = ws1.cell(row=i, column=col, value=val)
        c.font = body_font
        c.border = border
        if col in (1, 3, 5, 6):
            c.alignment = center_align
        else:
            c.alignment = body_align
        if fill:
            c.fill = fill
        if row[0] == 6:
            c.fill = critical_fill

widths1 = [4, 35, 8, 22, 32, 12, 90]
for i, w in enumerate(widths1, 1):
    ws1.column_dimensions[get_column_letter(i)].width = w

for r in range(5, 5 + len(data1)):
    ws1.row_dimensions[r].height = 95

ws1.freeze_panes = "A5"

ws1.cell(row=5 + len(data1) + 2, column=1, value="Leyenda:").font = Font(name=FONT_NAME, bold=True, size=10)
legend_rows = [
    "Llaves de identificación: ANIO, CCDD, NOMBREDD, CCPP, NOMBREPV, CCDI, NOMBREDI, CONGLOMERADO, NSELUA, UA",
    "Filtros base: RESFIN = 1 (encuesta completa), CODIGO = 1 (pequeños y medianos)",
    "FACTOR: factor de expansión muestral — obligatorio en cualquier estadística agregada",
    "P224A: variable objetivo principal (¿hubo pérdida total?)",
    "P224E_1..7: causa específica de la pérdida (variable objetivo multiclase)",
    "P212 / P213: vulnerabilidad hídrica (procedencia y sistema de riego)",
    "P223A / P223B_1..7: factores climáticos a nivel productor (solo ENA 2022)",
    "P236 / P238 / P240: uso de abono / fertilizantes / plaguicidas (índice de tecnificación)",
]
for i, line in enumerate(legend_rows, start=5 + len(data1) + 3):
    ws1.cell(row=i, column=1, value="•").alignment = center_align
    ws1.merge_cells(start_row=i, start_column=2, end_row=i, end_column=7)
    c = ws1.cell(row=i, column=2, value=line)
    c.font = body_font
    c.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)

# ============================================================
# Hoja 2 — Alertas territoriales
# ============================================================
ws2 = wb.create_sheet("Alertas territoriales")

ws2.merge_cells("A1:D1")
ws2["A1"] = "CosechaIA — Mapa de alertas territoriales y variables que las generan"
ws2["A1"].font = Font(name=FONT_NAME, bold=True, size=14, color="1F4E78")
ws2["A1"].alignment = Alignment(horizontal="center", vertical="center")
ws2.row_dimensions[1].height = 28

headers2 = ["#", "Tipo de alerta territorial", "Variables base", "Nivel geográfico"]
for col, h in enumerate(headers2, 1):
    c = ws2.cell(row=3, column=col, value=h)
    c.font = header_font
    c.fill = header_fill
    c.alignment = header_align
    c.border = border
ws2.row_dimensions[3].height = 30

data2 = [
    (1, "% productores con pérdida total", "P224A ponderado por FACTOR", "Departamento / Provincia / Distrito"),
    (2, "% superficie afectada", "P224D_SUP / P210_SUP agregado", "Departamento / Provincia / Distrito"),
    (3, "Alerta por sequía", "P224E_6 + P223B_1 + P224G_6", "Departamento / Provincia (Cajamarca)"),
    (4, "Alerta por heladas", "P224E_4 + P223B_3", "Departamento / Provincia (Puno)"),
    (5, "Alerta por plagas", "P224E_3 + P223B_7 + P224G_5", "Provincia / Distrito"),
    (6, "Alerta por inundaciones / huaycos", "P224E_1 + P224E_2 + P216_1 + P216_2", "Distrito"),
    (7, "Vulnerabilidad hídrica", "P212 = 1 (secano) + P213 = 7 (gravedad)", "Distrito"),
    (8, "Brecha de tecnificación", "P236 = 2 + P238 = 2 + P240 = 2", "Provincia / Distrito"),
    (9, "Estacionalidad del riesgo", "P209_MES + P224F_MES (solo 2019)", "Mensual por departamento"),
]

for i, row in enumerate(data2, start=4):
    fill = row_fill_alt if (i % 2 == 0) else None
    for col, val in enumerate(row, 1):
        c = ws2.cell(row=i, column=col, value=val)
        c.font = body_font
        c.border = border
        if col == 1:
            c.alignment = center_align
        else:
            c.alignment = body_align
        if fill:
            c.fill = fill

widths2 = [5, 38, 45, 35]
for i, w in enumerate(widths2, 1):
    ws2.column_dimensions[get_column_letter(i)].width = w

for r in range(4, 4 + len(data2)):
    ws2.row_dimensions[r].height = 32

ws2.freeze_panes = "A4"

# Nota final
nota_row = 4 + len(data2) + 2
ws2.merge_cells(start_row=nota_row, start_column=1, end_row=nota_row, end_column=4)
c = ws2.cell(row=nota_row, column=1, value="Nota: para generar alertas se debe agrupar siempre por (NOMBREDD, NOMBREPV, NOMBREDI) y ponderar por FACTOR.")
c.font = Font(name=FONT_NAME, italic=True, size=10, color="595959")
c.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)

# ============================================================
# Guardar
# ============================================================
out = r"C:\Users\Miguel\Documents\Proyectos\cosechaia\data\plantillas\CosechaIA_Variables_y_Alertas.xlsx"
wb.save(out)
print(f"OK: {out}")
