// ===========================================================================
//  SM ACADEMIA - Google Apps Script v2.5
//  Sheets ID: 1oHJIUoyR3V5N0iweWnMagZic_8YkWtVV6CsshXloX4k
// ===========================================================================

var SPREADSHEET_ID = '1oHJIUoyR3V5N0iweWnMagZic_8YkWtVV6CsshXloX4k';

// Columnas que deben almacenarse como número: normaliza "12,73" → 12.73
var NUMERIC_COLS_RE_ = /^(PRECIO|DESCUENTO|IMPORTE|TOTAL|HORAS|SUELDO|COSTE|AHORRO)/;

// ---------------------------------------------------------------------------
// Cuentas de correo de la empresa
// ---------------------------------------------------------------------------
var EMAIL_EMPRESA = {
  direccion:    'direccion@sm-academia.com',          // canal oficial + denuncia
  // Correo del director (respuestas a familias): NO se escribe en el repositorio. Se lee de la hoja CONFIG
  // (clave EMAIL_DIRECTOR); si falta, se usa el canal oficial.
  get director() { return configValor_('EMAIL_DIRECTOR') || this.direccion; },
  asesoria:     'info@vgasesoria.es',
};

// Un valor de la hoja CONFIG (columnas CLAVE y VALOR).
function configValor_(clave) {
  try {
    var sh = ss_().getSheetByName('CONFIG');
    if (!sh || sh.getLastRow() < 2) return '';
    var filas = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getDisplayValues();
    for (var i = 0; i < filas.length; i++) {
      if (String(filas[i][0]).trim() === clave) return String(filas[i][1]).trim();
    }
  } catch (e) {}
  return '';
}

function ss_() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

// ---------------------------------------------------------------------------
// GET - JSONP desde la app (solo lectura y PING)
// ---------------------------------------------------------------------------
function doGet(e) {
  var callback = (e && e.parameter && e.parameter.callback) ? e.parameter.callback : 'callback';
  var action   = (e && e.parameter && e.parameter.action)   ? e.parameter.action   : '';

  try {
    var result;
    switch (action) {

      case 'PING':
        result = { ok: true, ts: new Date().toISOString() };
        break;

      case 'GET_ALL':
        result = getAllData(e.parameter.ligero === 'ampa' ? 'ampa' : (e.parameter.ligero === '1' ? true : false));
        break;

      case 'APPEND':
        result = appendRow(
          e.parameter.sheet,
          JSON.parse(e.parameter.row || '{}')
        );
        break;

      case 'UPDATE':
        result = updateRow(
          e.parameter.sheet,
          e.parameter.id,
          JSON.parse(e.parameter.row || '{}')
        );
        break;

      case 'DELETE':
        result = deleteRow(e.parameter.sheet, e.parameter.id);
        break;

      case 'GET_NOMINA_PDF':
        result = getNominaPdf_(e.parameter.fileId);
        break;

      default:
        result = { ok: false, error: 'Accion desconocida: ' + action };
    }

    return jsonp(callback, result);

  } catch (err) {
    return jsonp(callback, { ok: false, error: err.toString() });
  }
}

// ---------------------------------------------------------------------------
// POST - app interna (APPEND/UPDATE/DELETE) + formulario publico
// ---------------------------------------------------------------------------
function doPost(e) {
  try {
    var body   = JSON.parse(e.postData.contents);
    var action = body.action || (e && e.parameter && e.parameter.action) || 'NUEVA_PREINSCRIPCION';
    var result;

    if (action === 'APPEND') {
      result = appendRow(body.sheet, body.row || {});
    } else if (action === 'APPEND_BATCH') {
      result = appendBatch(body.sheet, body.rows || []);
    } else if (action === 'UPDATE') {
      result = updateRow(body.sheet, body.id, body.row || {});
    } else if (action === 'DELETE') {
      result = deleteRow(body.sheet, body.id);
    } else if (action === 'DELETE_BATCH') {
      result = deleteBatch(body.sheet, body.ids || []);
    } else if (action === 'NUEVA_PREINSCRIPCION') {
      result = nuevaPreinscripcion(body);
    } else if (action === 'SEND_FACTURA_EMAIL') {
      result = sendFacturaEmail(body);
    } else if (action === 'LISTAR_DRIVE') {
      result = listarDrive_(body.folderId || '');
    } else if (action === 'GENERAR_PDF_FIRMADO') {
      result = generarPDFFirmado_(body.firmaId);
    } else if (action === 'ENVIAR_DOCS_ASESORIA') {
      result = enviarDocsAsesoria_();
    } else if (action === 'GET_FACTURAS_DRIVE') {
      result = getFacturasDrive_();
    } else if (action === 'GET_DRIVE_FACTURAS_METADATA') {
      result = getDriveFacturasMetadata_();
    } else if (action === 'GET_OLD_DB_FACTURAS') {
      result = getOldDBFacturas_();
    } else if (action === 'IMPORTAR_FACTURAS_HISTORICAS') {
      result = importarFacturasHistoricas_(body.filas || []);
    } else if (action === 'SUBIR_DOC_PERSONAL') {
      result = subirDocPersonal_(body);
    } else if (action === 'GUARDAR_FIRMA') {
      result = guardarFirma_(body);
    } else if (action === 'OBTENER_FIRMA') {
      result = obtenerFirma_(body);
    } else if (action === 'ESCANEAR_DOCS_PERSONAL') {
      result = escanearDocsPersonal_();
    } else if (action === 'ENVIAR_DOCS_LABORALES_ASESORIA') {
      result = enviarDocsLaboralesAsesoria_(body);
    } else if (action === 'ESCANEAR_DOCS_GASTO') {
      result = escanearDocsGasto_();
    } else if (action === 'LEER_DOC_GASTO') {
      result = leerDocGasto_(body.id);
    } else if (action === 'PREPARAR_ENVIO_ASESORIA') {
      result = prepararEnvioAsesoria_(body);
    } else if (action === 'PREPARAR_ASESORIA_DRIVE') {
      result = prepararAsesoriaEnDrive_(body.anyo || 2026);
    } else if (action === 'OBTENER_PDF_B64') {
      result = obtenerPdfB64_(body.fileId);
    } else if (action === 'GUARDAR_PDF_FIRMADO_PERSONAL') {
      result = guardarPdfFirmadoPersonal_(body);
    } else if (action === 'GENERAR_CONTRATO_AMPA') {
      result = generarContratoAmpa_(body);
    } else if (action === 'SUBIR_CNDS') {
      result = subirCNDS_(body);
    } else if (action === 'SUBIR_NOMINA_PDF') {
      result = subirNominaPdf_(body);
    } else if (action === 'ENVIAR_AVISOS_NOMINAS') {
      result = enviarAvisosNominas_(body);
    } else if (action === 'VERIFICAR_CLIENTE_RESERVA') {
      result = verificarClienteReserva_(body);
    } else if (action === 'CREAR_RESERVA_PUBLICA') {
      result = crearReservaPublica_(body);
    } else if (action === 'CANCELAR_RESERVA_PUBLICA') {
      result = cancelarReservaPublica_(body);
    } else if (action === 'GET_RESERVA_TOKEN') {
      result = getReservaPorToken_(body);
    } else if (action === 'GET_SLOTS_EXTERNOS') {
      result = getSlotsExternos_(body);
    } else if (action === 'CREAR_RESERVA_PENDIENTE') {
      result = crearReservaPendiente_(body);
    } else if (action === 'CONFIRMAR_PAGO_RESERVA') {
      result = confirmarPagoReserva_(body);
    } else if (action === 'FIRMAR_PROTOCOLO') {
      result = firmarProtocolo_(body);
    } else if (action === 'ENVIAR_AVISO_RESERVA_ADMIN') {
      result = enviarAvisoReservaAdmin_(body);
    } else if (action === 'STRIPE_WEBHOOK') {
      var whSecret = e && e.parameter && e.parameter.secret;
      var props    = PropertiesService.getScriptProperties();
      var stored   = props.getProperty('STRIPE_WEBHOOK_SECRET');
      if (!stored || whSecret !== stored) {
        result = { ok: false, error: 'unauthorized' };
      } else {
        result = stripeWebhook_(body);
      }
    } else if (action === 'ENVIAR_CONFIRMACION_CAMPUS') {
      result = enviarConfirmacionCampusNavidad_(body);
    } else {
      result = { ok: false, error: 'Accion desconocida: ' + action };
    }

    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// ---------------------------------------------------------------------------
// Helper JSONP
// ---------------------------------------------------------------------------
function jsonp(callback, data) {
  return ContentService
    .createTextOutput(callback + '(' + JSON.stringify(data) + ')')
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

// ===========================================================================
//  LEER TODAS LAS HOJAS
// ===========================================================================
function getAllData(ligero) {
  var book = ss_();
  // Carga ligera (monitores y entrenadores): sin finanzas, banco, facturas, reservas ni AMPA
  var soloAmpa = (ligero === 'ampa');
  var extraAmpa = { PAGOS:1, NOMINAS:1, SESIONES:1, ASISTENCIAS_FUTBOL:1, PREINSCRIPCIONES:1 };   // además, el perfil AMPA no usa esto
  var leer = function(nombre, pesada) { return (ligero && (pesada || (soloAmpa && extraAmpa[nombre]))) ? [] : sheetToJSON(book, nombre); };
  return {
    ok:                      true,
    clientes:                sheetToJSON(book, 'CLIENTES'),
    alumnos:                 sheetToJSON(book, 'ALUMNOS'),
    actividades:             sheetToJSON(book, 'ACTIVIDADES'),
    preinscripciones:        leer('PREINSCRIPCIONES', false),
    inscripciones:           sheetToJSON(book, 'INSCRIPCIONES'),
    pagos:                   leer('PAGOS', true),
    facturas:                leer('FACTURAS', true),
    personal:                sheetToJSON(book, 'PERSONAL'),
    ausencias:               sheetToJSON(book, 'AUSENCIAS'),
    registroHorario:         sheetToJSON(book, 'REGISTRO_HORARIO'),
    sesiones:                leer('SESIONES', false),
    asistenciasFutbol:       leer('ASISTENCIAS_FUTBOL', false),
    asistenciasExtra:        sheetToJSON(book, 'ASISTENCIAS_EXTRA'),
    nominas:                 leer('NOMINAS', false),
    gastos:                  leer('GASTOS', true),
    movimientosBancarios:    leer('MOVIMIENTOS_BANCARIOS', true),
    ampaSocios:              leer('AMPA_SOCIOS', true),
    ampaAlumnos:             leer('AMPA_ALUMNOS', true),
    encuestasSatisfaccion:   leer('ENCUESTAS_SATISFACCION', true),
    solicitudes:             sheetToJSON(book, 'SOLICITUDES'),
    bancoHistorico:          leer('BANCO_HISTORICO', true),
    pagadoresExternos:       leer('PAGADORES_EXTERNOS', true),
    firmasProtocolo:         sheetToJSON(book, 'FIRMAS_PROTOCOLO'),
    serviciosReservas:       leer('SERVICIOS_RESERVAS', true),
    reservas:                leer('RESERVAS', true),
    abonados:                leer('ABONADOS', true),
    docsGasto:               leer('DOCS_GASTO', true),
    docsPersonal:            sheetToJSON(book, 'DOCS_PERSONAL'),
    config:                  ligero ? {} : configCobro_(),
  };
}

// Datos de cobro que se envian a las familias. NO se escriben nunca en el repositorio (es publico).
// Se leen de la hoja CONFIG (columnas CLAVE y VALOR: COM_IBAN, COM_IBAN_AMPA, COM_BIZUM y los datos del emisor de
// facturas EMISOR_NIF, EMISOR_NOMBRE, EMISOR_DOMICILIO), que se
// puede editar desde la app de Google Sheets en el movil. Si falta un valor, se usa la propiedad
// del script con el mismo nombre (Configuracion del proyecto > Propiedades del script).
// Solo se devuelven en la carga de administracion.
function configCobro_() {
  var out = { COM_IBAN: '', COM_IBAN_AMPA: '', COM_BIZUM: '', EMISOR_NIF: '', EMISOR_NOMBRE: '', EMISOR_DOMICILIO: '' };
  var props = PropertiesService.getScriptProperties();
  Object.keys(out).forEach(function(k) { out[k] = props.getProperty(k) || ''; });
  try {
    var sh = ss_().getSheetByName('CONFIG');
    if (sh && sh.getLastRow() > 1) {
      sh.getRange(2, 1, sh.getLastRow() - 1, 2).getDisplayValues().forEach(function(r) {
        var k = String(r[0]).trim(), v = String(r[1]).trim();
        if (v && Object.prototype.hasOwnProperty.call(out, k)) out[k] = v;
      });
    }
  } catch (e) {}
  return out;
}

// Ejecutar UNA VEZ desde el editor GAS para convertir campos de dinero de texto a número.
// SEGURO: solo procesa celdas cuyo valor es un string puro (typeof === 'string').
// Números ya almacenados como número y fechas (Date objects) se dejan intactos.
function migrarImportesANumero() {
  var book = ss_();
  var CONFIG = [
    { sheet: 'PAGOS',         cols: ['IMPORTE','DESC_EUR','TOTAL_ESPERADO','TOTAL_RECIBIDO'] },
    { sheet: 'INSCRIPCIONES', cols: ['PRECIO_ACORDADO','DESCUENTO'] },
    { sheet: 'ACTIVIDADES',   cols: ['PRECIO'] },
    { sheet: 'FACTURAS',      cols: ['BASE_IMPONIBLE','DESCUENTO','TOTAL'] },
  ];
  var totalFixed = 0;
  CONFIG.forEach(function(cfg) {
    var sheet = book.getSheetByName(cfg.sheet);
    if (!sheet) return;
    var lastRow = sheet.getLastRow();
    var lastCol = sheet.getLastColumn();
    if (lastRow < 2) return;
    var headers = sheet.getRange(1,1,1,lastCol).getValues()[0].map(function(h){ return String(h).trim(); });
    var colIdxs = [];
    cfg.cols.forEach(function(col){ var idx=headers.indexOf(col); if(idx>=0) colIdxs.push(idx); });
    if (!colIdxs.length) return;
    var data = sheet.getRange(2,1,lastRow-1,lastCol).getValues();
    data.forEach(function(row, ri) {
      colIdxs.forEach(function(ci) {
        var v = row[ci];
        if (typeof v !== 'string' || v.trim() === '') return; // solo strings, nunca fechas ni números
        var n = parseFloat(v.replace(',','.'));
        if (isNaN(n) || !isFinite(n)) return;
        sheet.getRange(ri+2, ci+1).setValue(n);
        totalFixed++;
      });
    });
    Logger.log('Procesada: ' + cfg.sheet);
  });
  Logger.log('Total celdas convertidas: ' + totalFixed);
}

// Ejecutar UNA VEZ desde el editor GAS para migrar columnas HORA a texto plano
function migrarHorasATexto() {
  var book = ss_();
  var sheets = ['SESIONES', 'ACTIVIDADES', 'REGISTRO_HORARIO'];
  sheets.forEach(function(sName) {
    var sheet = book.getSheetByName(sName);
    if (!sheet) return;
    var lastRow = sheet.getLastRow();
    var lastCol = sheet.getLastColumn();
    if (lastRow < 2) return;
    var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    var horaIdxs = [];
    headers.forEach(function(h, i) { if (String(h).indexOf('HORA') !== -1) horaIdxs.push(i); });
    if (!horaIdxs.length) return;
    var data = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
    var dispM = sheet.getRange(2, 1, lastRow - 1, lastCol).getDisplayValues();
    data.forEach(function(row, ri) {
      horaIdxs.forEach(function(ci) {
        var v = row[ci];
        if (v instanceof Date) {
          var formatted = _horaDesdeCelda_(v, dispM[ri][ci]);
          var cell = sheet.getRange(ri + 2, ci + 1);
          cell.setNumberFormat('@');
          cell.setValue(formatted);
        }
      });
    });
    Logger.log('Migrado: ' + sName);
  });
  Logger.log('Migración completada');
}

// Convierte una hoja en array de objetos ([] si no existe)
function sheetToJSON(book, sheetName) {
  var sheet = book.getSheetByName(sheetName);
  if (!sheet) {
    Logger.log('AVISO: hoja no encontrada -> ' + sheetName);
    return [];
  }

  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];

  var data    = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = data[0].map(function(h) { return String(h).trim(); });
  var rows    = [];
  // Las celdas de hora que Sheets interpreta como TIME llegan como Date de 1899 y, al
  // formatearlas con otra zona horaria, se desplazan 46 min. Se lee el texto mostrado.
  var disp = headers.some(function(h) { return h.indexOf('HORA') !== -1; })
    ? sheet.getRange(1, 1, lastRow, lastCol).getDisplayValues() : null;

  for (var i = 1; i < data.length; i++) {
    var row     = data[i];
    var isEmpty = row.every(function(c) { return c === '' || c === null || c === undefined; });
    if (isEmpty) continue;

    var obj = {};
    headers.forEach(function(h, j) {
      var v = row[j];
      if (v instanceof Date) {
        if (h.indexOf('HORA') !== -1) {
          obj[h] = _horaDesdeCelda_(v, disp ? disp[i][j] : '');
        } else {
          obj[h] = Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
        }
      } else {
        // Para columnas de texto (ID_MONITOR, ALUMNOS_PRESENTES…) el formato @STRING@
        // garantiza que getValues() devuelve string; si legacy llega como número,
        // forzamos String() para no romper los split(',') / split(/[,;]/) del frontend
        if (_isTextCol_(h) && typeof v === 'number') {
          v = String(v);
        }
        obj[h] = (v !== null && v !== undefined) ? v : '';
      }
    });
    rows.push(obj);
  }
  return rows;
}

// ===========================================================================
//  Helper: columnas que siempre deben almacenarse como texto plano
//  (teléfonos, NIFs, IBANs, DNIs empiezan a veces por "+" y Sheets
//   los interpreta como fórmula si la celda no tiene formato texto)
// ===========================================================================
function _horaDesdeCelda_(date, shown) {
  var m = String(shown || '').trim().match(/^(\d{1,2}):(\d{2})/);
  if (m) return ('0' + m[1]).slice(-2) + ':' + m[2];
  return Utilities.formatDate(date, Session.getScriptTimeZone(), 'HH:mm');
}

// Añade una fila escribiendo con setValues sobre celdas ya formateadas como texto.
// appendRow interpreta "+34 600…" como fórmula (#ERROR!) aunque la celda sea de texto.
function _appendFilaTexto_(sheet, headers, newRow) {
  var rowNum = sheet.getLastRow() + 1;
  var range  = sheet.getRange(rowNum, 1, 1, headers.length);
  var fmts   = range.getNumberFormats()[0];
  var vals   = newRow.slice();
  headers.forEach(function(h, i) {
    if (_isTextCol_(h)) {
      fmts[i] = '@';
      if (vals[i] !== '' && vals[i] !== null && vals[i] !== undefined) vals[i] = String(vals[i]);
    }
  });
  range.setNumberFormats([fmts]);
  range.setValues([vals]);
  return rowNum;
}

function _isTextCol_(h) {
  return h.indexOf('HORA') !== -1
    || h === 'ALUMNOS_PRESENTES'
    || h === 'ID_MONITOR'      // "1,2" = dos monitores; sin texto lo lee como decimal 1.2
    || /^(TELEFONO|NIF|IBAN|DNI|CIF)/.test(h);
}

// ===========================================================================
//  APPEND - protegido con LockService para evitar IDs duplicados
// ===========================================================================
function appendRow(sheetName, rowObj) {
  var lock   = LockService.getScriptLock();
  var locked = false;
  try {
    lock.waitLock(12000);
    locked = true;

    var book  = ss_();
    var sheet = book.getSheetByName(sheetName);
    if (!sheet) return { ok: false, error: 'Hoja no encontrada: ' + sheetName };

    var lastCol = sheet.getLastColumn();
    if (lastCol < 1) return { ok: false, error: 'Sin cabeceras: ' + sheetName };

    var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0]
      .map(function(h) { return String(h).trim(); });

    var idCol = headers[0];

    if (idCol && !rowObj[idCol]) {
      rowObj[idCol] = nextId_(sheet, sheetName, headers);
    }

    if (idCol && rowObj[idCol]) {
      var existingId = String(rowObj[idCol]);
      var lastRow2   = sheet.getLastRow();
      if (lastRow2 > 1) {
        var existingIds = sheet.getRange(2, 1, lastRow2 - 1, 1).getValues();
        for (var k = 0; k < existingIds.length; k++) {
          if (String(existingIds[k][0]) === existingId) {
            return { ok: false, error: 'ID duplicado: ' + existingId, duplicate: true };
          }
        }
      }
    }

    var newRow = headers.map(function(h) {
      var v = (rowObj[h] !== undefined && rowObj[h] !== null) ? rowObj[h] : '';
      if (h.indexOf('HORA') !== -1 && v !== '') return String(v);
      if (/^(IMPORTE|PRECIO|TOTAL_ESPERADO|TOTAL_RECIBIDO|DESC_EUR|DESCUENTO|CUOTA|PRECIO_ACORDADO)$/.test(h) && v !== '') {
        var n = parseFloat(v); if (!isNaN(n)) return n;
      }
      return v;
    });

    // Forzar formato texto ANTES de escribir (teléfonos "+34…", NIFs, IBANs
    // empiezan por "+" y Sheets los interpreta como fórmula si no hay formato previo)
    _appendFilaTexto_(sheet, headers, newRow);

    return { ok: true, id: rowObj[idCol] || '' };

  } catch (err) {
    if (!locked) return { ok: false, error: 'Escritura simultanea. Reintenta.' };
    return { ok: false, error: err.toString() };
  } finally {
    if (locked) { try { lock.releaseLock(); } catch(e2) {} }
  }
}

// ===========================================================================
//  APPEND_BATCH - escribe múltiples filas en una sola llamada (un único lock)
// ===========================================================================
function appendBatch(sheetName, rows) {
  if (!rows || !rows.length) return { ok: true, count: 0 };
  var lock   = LockService.getScriptLock();
  var locked = false;
  try {
    lock.waitLock(30000);
    locked = true;

    var book  = ss_();
    var sheet = book.getSheetByName(sheetName);

    // Auto-crear la hoja con cabeceras si no existe
    if (!sheet) {
      sheet = book.insertSheet(sheetName);
      var firstRow = rows[0];
      var cols = Object.keys(firstRow);
      // Añadir columna ID como primera si no está
      if (cols[0] !== 'ID') cols.unshift('ID');
      sheet.appendRow(cols);
    }

    var lastCol  = sheet.getLastColumn();
    if (lastCol < 1) return { ok: false, error: 'Sin cabeceras: ' + sheetName };

    var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0]
      .map(function(h) { return String(h).trim(); });

    var idCol    = headers[0];
    // IDs con el mismo formato que las altas individuales (INSC-010, AF-025…), no «HOJA-0010»
    var primero  = nextId_(sheet, sheetName, headers);
    var mId      = /^(.*?)(\d+)$/.exec(String(primero));
    var idPref   = mId ? mId[1] : '';
    var idNum    = mId ? parseInt(mId[2], 10) : (parseInt(primero, 10) || 1);
    var idNumerico = !mId;
    var nuevoId  = function() {
      var n = idNum++;
      return idNumerico ? n : idPref + (n < 10 ? '00' + n : n < 100 ? '0' + n : String(n));
    };

    var matrix = [];
    var generatedIds = [];

    rows.forEach(function(rowObj) {
      if (idCol && !rowObj[idCol]) {
        rowObj[idCol] = nuevoId();
      }
      var newRow = headers.map(function(h) {
        var v = (rowObj[h] !== undefined && rowObj[h] !== null) ? rowObj[h] : '';
        if (h.indexOf('HORA') !== -1 && v !== '') return String(v);
        if (/^(IMPORTE|PRECIO|TOTAL_ESPERADO|TOTAL_RECIBIDO|DESC_EUR|DESCUENTO|CUOTA|PRECIO_ACORDADO)$/.test(h) && v !== '') {
          var n = parseFloat(v); if (!isNaN(n)) return n;
        }
        return v;
      });
      matrix.push(newRow);
      generatedIds.push(rowObj[idCol] || '');
    });

    if (matrix.length) {
      var startRow = sheet.getLastRow() + 1;
      // Forzar formato texto ANTES de escribir
      headers.forEach(function(h, i) {
        if (_isTextCol_(h)) {
          sheet.getRange(startRow, i + 1, matrix.length, 1).setNumberFormat('@');
        }
      });
      sheet.getRange(startRow, 1, matrix.length, matrix[0].length).setValues(matrix);
    }

    return { ok: true, count: matrix.length, ids: generatedIds };

  } catch (err) {
    if (!locked) return { ok: false, error: 'Escritura simultanea. Reintenta.' };
    return { ok: false, error: err.toString() };
  } finally {
    if (locked) { try { lock.releaseLock(); } catch(e2) {} }
  }
}

// ===========================================================================
//  UPDATE - protegido con LockService
// ===========================================================================
function updateRow(sheetName, id, rowObj) {
  var lock   = LockService.getScriptLock();
  var locked = false;
  try {
    lock.waitLock(12000);
    locked = true;

    var book  = ss_();
    var sheet = book.getSheetByName(sheetName);
    if (!sheet) return { ok: false, error: 'Hoja no encontrada: ' + sheetName };

    var lastRow = sheet.getLastRow();
    var lastCol = sheet.getLastColumn();
    if (lastRow < 2) return { ok: false, error: 'Hoja vacia' };

    var data    = sheet.getRange(1, 1, lastRow, lastCol).getValues();
    var headers = data[0].map(function(h) { return String(h).trim(); });

    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(id)) {
        var updatedRow = headers.map(function(h, j) {
          if (rowObj[h] !== undefined) {
            if (h.indexOf('HORA') !== -1 && rowObj[h] !== '') return String(rowObj[h]);
            if (/^(IMPORTE|PRECIO|TOTAL_ESPERADO|TOTAL_RECIBIDO|DESC_EUR|DESCUENTO|CUOTA|PRECIO_ACORDADO)$/.test(h) && rowObj[h] !== '') {
              var n = parseFloat(rowObj[h]); if (!isNaN(n)) return n;
            }
            return rowObj[h];
          }
          return data[i][j];
        });
        // Forzar formato texto ANTES de escribir
        headers.forEach(function(h, j) {
          if (_isTextCol_(h)) {
            sheet.getRange(i + 1, j + 1).setNumberFormat('@');
          }
        });
        sheet.getRange(i + 1, 1, 1, headers.length).setValues([updatedRow]);

        return { ok: true, id: id };
      }
    }
    return { ok: false, error: 'Fila no encontrada: ' + id };

  } catch (err) {
    if (!locked) return { ok: false, error: 'Escritura simultanea. Reintenta.' };
    return { ok: false, error: err.toString() };
  } finally {
    if (locked) { try { lock.releaseLock(); } catch(e2) {} }
  }
}

// ===========================================================================
//  DELETE_BATCH - elimina múltiples filas por ID en una pasada
// ===========================================================================
function deleteBatch(sheetName, ids) {
  if (!ids || !ids.length) return { ok: true, count: 0 };
  var book  = ss_();
  var sheet = book.getSheetByName(sheetName);
  if (!sheet) return { ok: false, error: 'Hoja no encontrada: ' + sheetName };

  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return { ok: true, count: 0 };

  var idSet = {};
  ids.forEach(function(id) { idSet[String(id)] = true; });

  var colIds = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  // Recorrer de abajo a arriba para que deleteRow no cambie índices
  var deleted = 0;
  for (var i = colIds.length - 1; i >= 0; i--) {
    if (idSet[String(colIds[i][0])]) {
      sheet.deleteRow(i + 2);
      deleted++;
    }
  }
  return { ok: true, count: deleted };
}

// ===========================================================================
//  DELETE
// ===========================================================================
function deleteRow(sheetName, id) {
  var book  = ss_();
  var sheet = book.getSheetByName(sheetName);
  if (!sheet) return { ok: false, error: 'Hoja no encontrada: ' + sheetName };

  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return { ok: false, error: 'Hoja vacia' };

  var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) {
      sheet.deleteRow(i + 2);
      return { ok: true };
    }
  }
  return { ok: false, error: 'Fila no encontrada: ' + id };
}

// ===========================================================================
//  GENERACION DE IDs AUTOMATICOS
// ===========================================================================
function nextId_(sheet, sheetName, headers) {
  var PREFIX_MAP = {
    'PREINSCRIPCIONES':       'PREINSC-',
    'INSCRIPCIONES':          'INSC-',
    'FACTURAS':               'FAC-',
    'AMPA_SOCIOS':            'SOC-',
    'AMPA_ALUMNOS':           'ALU-',
    'AUSENCIAS':              'AUS-',
    'REGISTRO_HORARIO':       'RH-',
    'ASISTENCIAS_FUTBOL':     'AF-',
    'ASISTENCIAS_EXTRA':      'AE-',
    'SESIONES':               'SES-',
    'NOMINAS':                'NOM-',
    'ENCUESTAS_SATISFACCION': 'ENC-',
    'PAGADORES_EXTERNOS':     'PE-',
    'FIRMAS_PROTOCOLO':       'FIRMA-',
    'DOCS_GASTO':             'DG-',
    'DOCS_PERSONAL':          'DP-',
  };

  var prefix  = PREFIX_MAP[sheetName];
  var lastRow = sheet.getLastRow();

  if (prefix) {
    var num = 1;
    if (lastRow > 1) {
      var vals = sheet.getRange(2, 1, lastRow - 1, 1).getValues()
        .map(function(r) { return String(r[0]); })
        .filter(function(v) { return v.indexOf(prefix) === 0; })
        .map(function(v) { return parseInt(v.replace(prefix, ''), 10) || 0; });
      if (vals.length) num = Math.max.apply(null, vals) + 1;
    }
    return prefix + (num < 10 ? '00' + num : num < 100 ? '0' + num : String(num));
  } else {
    if (lastRow < 2) return 1;
    var nums = sheet.getRange(2, 1, lastRow - 1, 1).getValues()
      .map(function(r) { return parseInt(r[0], 10) || 0; });
    return nums.length ? Math.max.apply(null, nums) + 1 : 1;
  }
}

// ===========================================================================
//  NORMALIZACION DE TEXTO (elimina tildes para comparar)
// ===========================================================================
function stripAccents_(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
}

// ===========================================================================
//  PREINSCRIPCION PUBLICA (desde inscripcion.html)
// ===========================================================================
// Con candado: dos envíos casi simultáneos del formulario (reintento de Jetpack, doble clic)
// calculaban el mismo ID y se guardaban dos filas iguales.
function nuevaPreinscripcion(data) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (e) { return { ok: false, error: 'Escritura simultanea. Reintenta.' }; }
  try { return nuevaPreinscripcion_(data); }
  finally { try { lock.releaseLock(); } catch (e2) {} }
}

function nuevaPreinscripcion_(data) {
  var book  = ss_();
  var sheet = book.getSheetByName('PREINSCRIPCIONES');
  if (!sheet) return { ok: false, error: 'Hoja PREINSCRIPCIONES no encontrada' };

  var lastCol = sheet.getLastColumn();
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0]
    .map(function(h) { return String(h).trim(); });

  // Acepta claves en mayusculas (manual/API) y minusculas (formulario web)
  var d = data;
  var nombreNormRaw = d.NOMBRE_ALUMNO   || d.nombre_alumno   || '';
  var emailRaw      = d.EMAIL_TUTOR1    || d.email_tutor1    || d.EMAIL_TUTOR || d.email_tutor || '';
  var nombreNorm    = stripAccents_(nombreNormRaw);
  var emailNorm     = String(emailRaw).toLowerCase().trim();

  var actividadInteres = d.ACTIVIDADES || d.actividades ||
    d.ACTIVIDAD_INTERES || d.actividad_interes ||
    (Array.isArray(d.actividades) ? d.actividades.join(', ') : '');

  // Dedup: mismo alumno (nombre + apellidos) + mismo email + mismo centro + mismas actividades.
  // Así un hermano con el mismo nombre de pila, o el mismo alumno en otra actividad
  // (p. ej. campus semana 1 y semana 2), no se descartan como duplicado.
  var apellidosNorm = stripAccents_(d.APELLIDOS_ALUMNO || d.apellidos_alumno || '').trim();
  var centroNorm    = stripAccents_(d.CENTRO || d.centro || 'ESCALERITAS').trim();
  var actividadNorm = stripAccents_(actividadInteres).trim();
  var existing = sheetToJSON(book, 'PREINSCRIPCIONES');
  var dup = existing.some(function(r) {
    if (String(r.ESTADO || '').toUpperCase() === 'RECHAZADA') return false;
    var mismoNombre = nombreNorm && stripAccents_(r.NOMBRE_ALUMNO || '') === nombreNorm;
    var mismoApe    = stripAccents_(r.APELLIDOS_ALUMNO || '').trim() === apellidosNorm;
    var mismoEmail  = emailNorm  && String(r.EMAIL_TUTOR1 || r.EMAIL_TUTOR || '').toLowerCase() === emailNorm;
    var mismoCentro = stripAccents_(r.CENTRO || 'ESCALERITAS').trim() === centroNorm;
    var mismaAct    = stripAccents_(r.ACTIVIDADES || '').trim() === actividadNorm;
    return mismoNombre && mismoApe && mismoEmail && mismoCentro && mismaAct;
  });

  if (dup) return { ok: false, duplicate: true };

  var id = nextId_(sheet, 'PREINSCRIPCIONES', headers);

  // Las claves coinciden exactamente con los encabezados de la hoja PREINSCRIPCIONES
  var rowObj = {
    ID_PREINSCRIPCION: id,
    FECHA:             Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'),
    ESTADO:            'RECIBIDA',
    CURSO_ACADEMICO:   d.CURSO_ACADEMICO  || d.curso_academico  || '',
    CENTRO:            d.CENTRO           || d.centro           || 'ESCALERITAS',
    NOMBRE_ALUMNO:     String(nombreNormRaw).toUpperCase().trim(),
    APELLIDOS_ALUMNO:  String(d.APELLIDOS_ALUMNO || d.apellidos_alumno || '').toUpperCase().trim(),
    FECHA_NAC:         d.FECHA_NAC        || d.fecha_nac        || '',
    CURSO_ALUMNO:      d.CURSO_ALUMNO     || d.curso_alumno     || '',
    SALUD:             d.SALUD            || d.salud            || '',
    OBSERVACIONES:     d.OBSERVACIONES    || d.observaciones    || d.NOTAS || d.notas || '',
    NOMBRE_TUTOR1:     String(d.NOMBRE_TUTOR1    || d.nombre_tutor1    || d.NOMBRE_TUTOR    || d.nombre_tutor    || '').toUpperCase().trim(),
    APELLIDOS_TUTOR1:  String(d.APELLIDOS_TUTOR1 || d.apellidos_tutor1 || d.APELLIDOS_TUTOR || d.apellidos_tutor || '').toUpperCase().trim(),
    RELACION_TUTOR1:   d.RELACION_TUTOR1  || d.relacion_tutor1  || d.RELACION_TUTOR || d.relacion_tutor || '',
    NIF_TUTOR1:        d.NIF_TUTOR1       || d.nif_tutor1       || d.NIF_TUTOR || d.nif_tutor || '',
    TELEFONO_TUTOR1:   d.TELEFONO_TUTOR1  || d.telefono_tutor1  || d.TELEFONO_TUTOR || d['TELÉFONO_TUTOR'] || '',
    EMAIL_TUTOR1:      emailNorm,
    NOMBRE_TUTOR2:     String(d.NOMBRE_TUTOR2    || d.nombre_tutor2    || '').toUpperCase().trim(),
    APELLIDOS_TUTOR2:  String(d.APELLIDOS_TUTOR2 || d.apellidos_tutor2 || '').toUpperCase().trim(),
    RELACION_TUTOR2:   d.RELACION_TUTOR2  || d.relacion_tutor2  || '',
    NIF_TUTOR2:        d.NIF_TUTOR2       || d.nif_tutor2       || '',
    TELEFONO_TUTOR2:   d.TELEFONO_TUTOR2  || d.telefono_tutor2  || '',
    EMAIL_TUTOR2:      String(d.EMAIL_TUTOR2 || d.email_tutor2 || '').toLowerCase().trim(),
    AUTORIZA_IMAGEN:   d.AUTORIZA_IMAGEN  || d.autoriza_imagen  || 'NO',
    ACEPTA_DATOS:      d.ACEPTA_DATOS     || d.acepta_datos     || '',
    ACEPTA_DATOS_SALUD:d.ACEPTA_DATOS_SALUD || d.acepta_datos_salud || '',
    SOCIO_AMPA:        d.SOCIO_AMPA       || d.socio_ampa       || '',
    IBAN:              d.IBAN             || d.iban             || '',
    ACTIVIDADES:       actividadInteres,
    DIAS_DISPONIBLES:  d.DIAS_DISPONIBLES || d.dias_disponibles || '',
  };

  var newRow = headers.map(function(h) {
    return rowObj[h] !== undefined ? rowObj[h] : '';
  });
  // Teléfono, NIF, IBAN… como texto: "+34 600…" se interpretaba como fórmula (#ERROR!)
  _appendFilaTexto_(sheet, headers, newRow);

  return { ok: true, id: id };
}

// ===========================================================================
//  ALERTAS DE IMPAGOS (ejecutar manualmente o con trigger semanal)
// ===========================================================================
function sendAlertsImpagos() {
  var book     = ss_();
  var pagos    = sheetToJSON(book, 'PAGOS');
  var alumnos  = sheetToJSON(book, 'ALUMNOS');
  var clientes = sheetToJSON(book, 'CLIENTES');
  var enviados = 0;

  pagos
    .filter(function(p) { return String(p.ESTADO || '').toUpperCase() === 'PENDIENTE'; })
    .forEach(function(p) {
      var alumno  = alumnos.find(function(a) { return String(a.ID_ALUMNO) === String(p.ID_ALUMNO); });
      var cliente = alumno ? clientes.find(function(c) { return String(c.ID_CLIENTE) === String(alumno.ID_CLIENTE); }) : null;
      if (cliente && cliente.EMAIL) {
        MailApp.sendEmail({
          to:      cliente.EMAIL,
          subject: 'SM Academia - Recordatorio de pago pendiente',
          body:    'Estimado/a ' + cliente.NOMBRE + ',\n\n' +
                   'Tiene un pago pendiente:\n' +
                   '  Concepto: ' + (p.CONCEPTO || '-') + '\n' +
                   '  Mes:      ' + (p.MES || '-') + '\n' +
                   '  Importe:  ' + (p.TOTAL_FACTURADO || '-') + ' EUR\n\n' +
                   'Contacte con nosotros para regularizarlo.\n\nSM Academia',
        });
        enviados++;
      }
    });

  return { ok: true, alertas: enviados };
}

// ===========================================================================
//  DIAGNOSTICO - ejecutar desde el editor para ver errores
// ===========================================================================
function diagnostico() {
  try {
    var book   = ss_();
    var sheets = book.getSheets().map(function(s) { return s.getName(); });
    Logger.log('Hojas encontradas: ' + JSON.stringify(sheets));

    var esperadas = [
      'CLIENTES','ALUMNOS','ACTIVIDADES','PREINSCRIPCIONES','INSCRIPCIONES',
      'PAGOS','FACTURAS','PERSONAL','AUSENCIAS','REGISTRO_HORARIO',
      'SESIONES','ASISTENCIAS_FUTBOL','ASISTENCIAS_EXTRA','NOMINAS',
      'GASTOS','MOVIMIENTOS_BANCARIOS','AMPA_SOCIOS','AMPA_ALUMNOS',
      'ENCUESTAS_SATISFACCION',
    ];

    var faltantes = esperadas.filter(function(n) { return sheets.indexOf(n) === -1; });
    if (faltantes.length) {
      Logger.log('HOJAS FALTANTES: ' + JSON.stringify(faltantes));
    } else {
      Logger.log('OK: Todas las hojas encontradas');
    }

    var result = getAllData();
    Logger.log('GET_ALL ok=' + result.ok);
    Logger.log('Clientes: '  + result.clientes.length);
    Logger.log('Personal: '  + result.personal.length);
    Logger.log('Encuestas: ' + result.encuestasSatisfaccion.length);

  } catch(err) {
    Logger.log('ERROR: ' + err.toString());
  }
}

// ===========================================================================
//  ENVÍO DE AVISO DE FACTURA POR EMAIL
// ===========================================================================
function sendFacturaEmail(body) {
  var to      = body.email;
  var nombre  = body.nombre  || 'cliente';
  var numFac  = body.numFac  || '';
  var total   = body.total   || '';
  var portal  = 'https://smacademia.github.io/smAPP360/';

  if (!to) return { ok: false, error: 'Sin email destinatario' };

  var asunto = 'Factura disponible · ' + numFac + ' — SM Academia';

  var html = '<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;color:#222">'
    + '<div style="background:#2e7d32;padding:24px 32px;border-radius:8px 8px 0 0">'
    +   '<h1 style="color:#fff;margin:0;font-size:22px">SM Academia</h1>'
    + '</div>'
    + '<div style="background:#f9f9f9;padding:28px 32px;border-radius:0 0 8px 8px;border:1px solid #e0e0e0;border-top:none">'
    +   '<p>Hola <strong>' + nombre + '</strong>,</p>'
    +   '<p>Ya tienes disponible tu última factura en la app <strong>SM APP 360°</strong>.</p>'
    +   '<table style="margin:20px 0;border-collapse:collapse;width:100%">'
    +     '<tr><td style="padding:6px 0;color:#666;width:140px">Número de factura</td>'
    +         '<td style="padding:6px 0;font-weight:bold">' + numFac + '</td></tr>'
    +     (total ? '<tr><td style="padding:6px 0;color:#666">Importe</td>'
    +              '<td style="padding:6px 0;font-weight:bold">' + total + ' €</td></tr>' : '')
    +   '</table>'
    +   '<p style="margin:28px 0 8px">'
    +     '<a href="' + portal + '" style="background:#2e7d32;color:#fff;padding:12px 28px;'
    +     'border-radius:6px;text-decoration:none;font-size:15px;background:#2e7d32">Acceder a la app</a>'
    +   '</p>'
    +   '<p style="margin-top:32px;font-size:12px;color:#999">SM Academia de Fútbol · '
    +   'Este mensaje es informativo. Puedes consultar y descargar tu factura desde el portal de familias.</p>'
    + '</div>'
    + '</div>';

  try {
    MailApp.sendEmail({
      to:       to,
      replyTo:  EMAIL_EMPRESA.direccion,
      name:     'SM Academia',
      subject:  asunto,
      htmlBody: html,
    });
    return { ok: true };
  } catch(err) {
    return { ok: false, error: err.toString() };
  }
}

// ===========================================================================
//  EXPLORADOR DE GOOGLE DRIVE
// ===========================================================================
var MIME_VISIBLES_ = [
  'application/vnd.google-apps.document',
  'application/vnd.google-apps.presentation',
  'application/vnd.google-apps.spreadsheet',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

function listarDrive_(folderId) {
  var folder;
  try {
    folder = folderId ? DriveApp.getFolderById(folderId) : DriveApp.getRootFolder();
  } catch(e) {
    return { ok: false, error: 'Carpeta no accesible: ' + e.message };
  }

  var items = [];

  var subs = folder.getFolders();
  while (subs.hasNext()) {
    var f = subs.next();
    items.push({ tipo: 'carpeta', id: f.getId(), nombre: f.getName() });
  }

  var files = folder.getFiles();
  while (files.hasNext()) {
    var f = files.next();
    if (MIME_VISIBLES_.indexOf(f.getMimeType()) < 0) continue;
    var id   = f.getId();
    var mime = f.getMimeType();
    var url  = f.getUrl();
    var prev = (mime === 'application/vnd.google-apps.document')
      ? 'https://docs.google.com/document/d/' + id + '/preview'
      : 'https://drive.google.com/file/d/' + id + '/preview';
    items.push({ tipo: 'archivo', id: id, nombre: f.getName(), url: url, previewUrl: prev, mime: mime });
  }

  items.sort(function(a, b) {
    if (a.tipo !== b.tipo) return a.tipo === 'carpeta' ? -1 : 1;
    return a.nombre.localeCompare(b.nombre, 'es');
  });

  var padre = folderId ? folder.getParents() : null;
  var padreId = (padre && padre.hasNext()) ? padre.next().getId() : '';

  return {
    ok:      true,
    id:      folder.getId(),
    nombre:  folder.getName(),
    padreId: padreId,
    items:   items,
  };
}

// ===========================================================================
//  GENERACIÓN DE PDF FIRMADO
// ===========================================================================
var PROTO_GDOC_IDS_ = {
  'lgtbiq':                '1nev6zQDFju1dDCKaUZc6wtcesD1_sG6UnxqHmWA8XCI',
  'manual-empleado':       '1fE_6Lk2QJhQ8-SG_ytILdqn39g7pBRf0ag_eQmcQMTg',
  'operativo-escaleritas': '13FOWFnuadOOpniQ14TB9wG_Y1LXOgkap',
};

function generarPDFFirmado_(firmaId) {
  var book   = ss_();
  var firmas = sheetToJSON(book, 'FIRMAS_PROTOCOLO');
  var firma  = null;
  for (var i = 0; i < firmas.length; i++) {
    if (String(firmas[i].ID) === String(firmaId)) { firma = firmas[i]; break; }
  }
  if (!firma) return { ok: false, error: 'Firma no encontrada: ' + firmaId };

  var nombre    = firma.NOMBRE    || '';
  var fechaRaw  = firma.FECHA     || '';
  var hora      = firma.HORA      || '';
  var tituloDoc = firma.TITULO_DOC || '';
  var docId     = firma.DOC_ID    || '';
  var rawB64    = String(firma.FIRMA_IMG || '').replace(/^data:image\/[a-z]+;base64,/, '');

  // Normalizar fecha a DD/MM/YYYY para mostrar en el PDF
  // Acepta ISO (2026-10-09), DD/MM/YYYY (09/10/2026) y DD/MM/YY (09/10/26)
  var fecha = fechaRaw;
  var isoMatch = fechaRaw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    fecha = isoMatch[3] + '/' + isoMatch[2] + '/' + isoMatch[1];
  }

  if (!rawB64) return { ok: false, error: 'Imagen de firma no encontrada' };

  var imgBlob;
  try {
    imgBlob = Utilities.newBlob(Utilities.base64Decode(rawB64), 'image/jpeg', 'firma.jpg');
  } catch(e) {
    try {
      imgBlob = Utilities.newBlob(Utilities.base64Decode(rawB64), 'image/png', 'firma.png');
    } catch(e2) {
      return { ok: false, error: 'Error decodificando firma: ' + e2.message };
    }
  }

  var driveFileId = PROTO_GDOC_IDS_[docId];
  var newDoc;
  try {
    if (driveFileId) {
      // Copiar el Google Doc original e inyectar la firma
      var copia = DriveApp.getFileById(driveFileId).makeCopy(
        'Firmado_' + nombre.replace(/\s+/g,'_') + '_' + fechaRaw.replace(/\//g,'-')
      );
      newDoc = DocumentApp.openById(copia.getId());
      var body = newDoc.getBody();

      // Reemplazar placeholder con bloque de firma
      var found = body.findText('\\{\\{FIRMA_TRABAJADOR\\}\\}');
      if (found) {
        var textEl = found.getElement();
        var parent = textEl.getParent();
        var parentType = parent.getType();

        if (parentType === DocumentApp.ElementType.PARAGRAPH &&
            parent.getParent().getType() === DocumentApp.ElementType.TABLE_CELL) {
          // Placeholder dentro de celda de tabla
          var cell     = parent.getParent();
          var row      = cell.getParent();
          var table    = row.getParent();
          var rowIndex = table.getChildIndex(row);

          // Rellenar las demás celdas del row (Nombre | DNI | Fecha | Firma)
          if (row.getNumCells() >= 4) {
            var c0 = row.getCell(0); if (!c0.getText().trim()) c0.setText(nombre);
            var c1 = row.getCell(1); if (!c1.getText().trim()) c1.setText('—');
            var c2 = row.getCell(2); if (!c2.getText().trim()) c2.setText(fecha + ' ' + hora);
          } else if (row.getNumCells() >= 1) {
            row.getCell(0).setText(nombre + '  ·  ' + fecha + ' ' + hora);
          }

          // Sustituir celda de firma con imagen
          cell.clear();
          cell.appendParagraph('').appendInlineImage(imgBlob).setWidth(110).setHeight(42);

          // Eliminar filas vacías que quedan debajo
          var nRows = table.getNumRows();
          for (var r = nRows - 1; r > rowIndex; r--) {
            var testRow = table.getRow(r);
            var isEmpty = true;
            for (var c = 0; c < testRow.getNumCells(); c++) {
              if (testRow.getCell(c).getText().trim()) { isEmpty = false; break; }
            }
            if (isEmpty) table.removeRow(r);
          }

        } else if (parentType === DocumentApp.ElementType.PARAGRAPH) {
          // Placeholder en párrafo libre del body
          // No se puede usar removeChild si es el último párrafo — reemplazar texto en su lugar
          var idx = body.getChildIndex(parent);
          parent.replaceText('\\{\\{FIRMA_TRABAJADOR\\}\\}', 'Firmado digitalmente por: ' + nombre);
          parent.setSpacingBefore(6);
          body.insertParagraph(idx + 1, 'Fecha: ' + fecha + '  ·  Hora: ' + hora);
          body.insertParagraph(idx + 2, '').appendInlineImage(imgBlob).setWidth(190).setHeight(65);
        }
      } else {
        // Sin placeholder: añadir al final
        body.appendHorizontalRule();
        body.appendParagraph('FIRMA DEL/LA TRABAJADOR/A').setBold(true);
        body.appendParagraph(nombre + '  ·  ' + fecha + '  ·  ' + hora);
        body.appendParagraph('').appendInlineImage(imgBlob).setWidth(190).setHeight(65);
      }
      newDoc.saveAndClose();
    } else {
      // Sin Google Doc: generar certificado
      newDoc = DocumentApp.create(
        'Cert_Firma_' + nombre.replace(/\s+/g,'_') + '_' + fecha.replace(/\//g,'-')
      );
      var body = newDoc.getBody();
      body.appendParagraph('SM ACADEMIA SPORTS & FOOTBALL')
        .setHeading(DocumentApp.ParagraphHeading.HEADING1)
        .setAlignment(DocumentApp.HorizontalAlignment.CENTER);
      body.appendParagraph('Certificado de firma de protocolo')
        .setHeading(DocumentApp.ParagraphHeading.HEADING2)
        .setAlignment(DocumentApp.HorizontalAlignment.CENTER);
      body.appendHorizontalRule();
      body.appendParagraph('DOCUMENTO: ' + tituloDoc);
      body.appendParagraph('');
      body.appendParagraph('Nombre y apellidos: ' + nombre);
      body.appendParagraph('Fecha: ' + fecha + '  ·  Hora: ' + hora);
      body.appendParagraph('');
      body.appendParagraph('Firma:');
      body.appendParagraph('').appendInlineImage(imgBlob).setWidth(190).setHeight(65);
      body.appendHorizontalRule();
      body.appendParagraph('Documento generado por SM Academia · ' + fecha)
        .setFontSize(8).setItalic(true);
      newDoc.saveAndClose();
    }

    // Exportar como PDF
    var pdfBlob = DriveApp.getFileById(newDoc.getId()).getAs(MimeType.PDF);
    pdfBlob.setName('Protocolo_' + nombre.replace(/\s+/g,'_') + '_' + fecha.replace(/\//g,'-') + '.pdf');

    var folder  = _carpetaFirmados_();
    var pdfFile = folder.createFile(pdfBlob);
    pdfFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    // Borrar copia intermedia
    DriveApp.getFileById(newDoc.getId()).setTrashed(true);

    var pdfId  = pdfFile.getId();
    var pdfUrl = pdfFile.getUrl();

    // Actualizar fila en FIRMAS_PROTOCOLO con PDF_ID y PDF_URL
    var sheet = book.getSheetByName('FIRMAS_PROTOCOLO');
    if (sheet && sheet.getLastRow() > 1) {
      var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      var colPdfId  = headers.indexOf('PDF_ID')  + 1;
      var colPdfUrl = headers.indexOf('PDF_URL') + 1;
      var colId     = headers.indexOf('ID')      + 1;
      if (colId > 0) {
        var vals = sheet.getRange(2, colId, sheet.getLastRow() - 1, 1).getValues();
        for (var r = 0; r < vals.length; r++) {
          if (String(vals[r][0]) === String(firmaId)) {
            if (colPdfId  > 0) sheet.getRange(r + 2, colPdfId ).setValue(pdfId);
            if (colPdfUrl > 0) sheet.getRange(r + 2, colPdfUrl).setValue(pdfUrl);
            break;
          }
        }
      }
    }

    return { ok: true, pdfId: pdfId, pdfUrl: pdfUrl };

  } catch(e) {
    return { ok: false, error: e.message };
  }
}

function _carpetaFirmados_() {
  var name = 'SM Academia — Documentos Firmados';
  var it   = DriveApp.getFoldersByName(name);
  return it.hasNext() ? it.next() : DriveApp.createFolder(name);
}

// ===========================================================================
//  ASESORÍA — LISTADO DE PDFs Y PREPARACIÓN DE CARPETA DRIVE
// ===========================================================================
var DRIVE_FAC_EMITIDAS_  = '1PqKU6DfAElQigDPDkBLnuNEklSZplRBn'; // carpeta FACTURAS
var DRIVE_FAC_RECIBIDAS_ = '1i09bvwehgbDlaywAu1ED_M0J-V_j3Oqv'; // carpeta PROOVEDORES FACTURAS
var OLD_SS_ID_           = '1nx1wbPyUKDvjsvGUSKaDjClF526S46WDGfyZXkLc4Hc'; // app anterior
var DRIVE_SM_ROOT_       = '1cnL0es8vW8wpb-Dcv0BrYyc5FkkgQCH7'; // carpeta SM ACADEMIA

function getFacturasDrive_() {
  try {
    var folder = DriveApp.getFolderById(DRIVE_FAC_EMITIDAS_);
    var files  = folder.getFiles();
    var list   = [];
    while (files.hasNext()) {
      var f = files.next();
      list.push({
        id:     f.getId(),
        nombre: f.getName(),
        fecha:  Utilities.formatDate(f.getDateCreated(), Session.getScriptTimeZone(), 'yyyy-MM-dd'),
        url:    f.getUrl(),
        bytes:  f.getSize()
      });
    }
    list.sort(function(a,b){ return a.nombre.localeCompare(b.nombre,'es'); });
    return { ok: true, files: list };
  } catch(e) {
    return { ok: false, error: e.toString() };
  }
}

function prepararAsesoriaEnDrive_(anyo) {
  anyo = parseInt(anyo) || 2026;
  try {
    var raiz   = DriveApp.getFolderById(DRIVE_SM_ROOT_);
    var nombre = 'Asesoría ' + anyo + ' · SM Academia';
    var dest   = _goc_(raiz, nombre);

    // ── Ingresos ──
    var ingF  = _goc_(dest, '📥 INGRESOS – Facturas emitidas');
    var tiFs  = [
      _goc_(ingF, 'T1 · Enero–Marzo'),
      _goc_(ingF, 'T2 · Abril–Junio'),
      _goc_(ingF, 'T3 · Julio–Septiembre'),
      _goc_(ingF, 'T4 · Octubre–Diciembre'),
    ];
    var facF     = DriveApp.getFolderById(DRIVE_FAC_EMITIDAS_);
    var fFiles   = facF.getFiles();
    var nIng = 0, nDupes = 0;
    var vistos = {};
    while (fFiles.hasNext()) {
      var ff      = fFiles.next();
      var created = ff.getDateCreated();
      if (created.getFullYear() !== anyo) continue;
      var n = ff.getName();
      if (vistos[n]) { nDupes++; continue; }
      vistos[n] = true;
      var mes = created.getMonth() + 1;
      var ti  = Math.min(3, Math.floor((mes - 1) / 3));
      ff.makeCopy(n, tiFs[ti]);
      nIng++;
    }

    // ── Gastos ──
    var gasF   = _goc_(dest, '📤 GASTOS – Facturas recibidas');
    var provF  = DriveApp.getFolderById(DRIVE_FAC_RECIBIDAS_);
    var provIt = provF.getFolders();
    var nGas   = 0;
    while (provIt.hasNext()) {
      var pf    = provIt.next();
      var dest2 = _goc_(gasF, pf.getName());
      var pFils = pf.getFiles();
      while (pFils.hasNext()) {
        var pf2 = pFils.next();
        if (pf2.getDateCreated().getFullYear() !== anyo) continue;
        pf2.makeCopy(pf2.getName(), dest2);
        nGas++;
      }
    }

    return {
      ok:             true,
      url:            dest.getUrl(),
      nombre:         nombre,
      ingresosCopiadas: nIng,
      gastosCopiadas:   nGas,
      duplicadosSaltados: nDupes
    };
  } catch(e) {
    return { ok: false, error: e.toString() };
  }
}

function _goc_(parent, name) {
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

// ---------------------------------------------------------------------------
//  Metadatos de PDFs de Drive + detección de ya importados
// ---------------------------------------------------------------------------
function getDriveFacturasMetadata_() {
  try {
    var folder = DriveApp.getFolderById(DRIVE_FAC_EMITIDAS_);
    var files  = folder.getFiles();

    // Números ya en la hoja FACTURAS (serie ANT = importadas antes)
    var sheet    = ss_().getSheetByName('FACTURAS');
    var yaEnDB   = {};
    if (sheet && sheet.getLastRow() > 1) {
      var vals = sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
      var hdrs = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      var iSerie = hdrs.indexOf('SERIE');
      var iNum   = hdrs.indexOf('NUMERO');
      if (iSerie >= 0 && iNum >= 0) {
        vals.forEach(function(r) {
          if (String(r[iSerie]).toUpperCase() === 'ANT') {
            yaEnDB[parseInt(r[iNum]) || 0] = true;
          }
        });
      }
    }

    var list = [];
    while (files.hasNext()) {
      var f = files.next();
      if (f.getMimeType() !== 'application/pdf') continue;
      var nombre = f.getName();

      // Extraer número: "Factura_NNN_NOMBRE.pdf" ó "Factura NNN.pdf" ó "Factura NNN NOMBRE.pdf"
      var mNum = nombre.match(/Factura[_ ](\d+)/i);
      if (!mNum) continue;
      var num = parseInt(mNum[1]);
      if (!num) continue;

      // Extraer cliente: texto después del número, sin extensión
      var mCli = nombre.match(/Factura[_ ]\d+[_ ](.+?)\.pdf$/i);
      var cliente = mCli ? mCli[1].replace(/_/g, ' ').trim() : '';

      var fechaCreada = f.getDateCreated();
      list.push({
        id:         f.getId(),
        nombre:     nombre,
        numero:     num,
        cliente:    cliente,
        fecha:      Utilities.formatDate(fechaCreada, Session.getScriptTimeZone(), 'yyyy-MM-dd'),
        url:        f.getUrl(),
        yaImportada: yaEnDB[num] === true
      });
    }

    list.sort(function(a, b) { return a.numero - b.numero; });
    return { ok: true, files: list };
  } catch(e) {
    return { ok: false, error: e.toString() };
  }
}

// ---------------------------------------------------------------------------
//  Lectura del spreadsheet antiguo para cruzar importes
// ---------------------------------------------------------------------------
function getOldDBFacturas_() {
  try {
    var ss     = SpreadsheetApp.openById(OLD_SS_ID_);
    var sheets = ss.getSheets();
    var hojas  = sheets.map(function(s) { return s.getName(); });
    var result = [];

    sheets.forEach(function(sheet) {
      if (sheet.getLastRow() < 2) return;
      var vals = sheet.getRange(1, 1, sheet.getLastRow(), sheet.getLastColumn()).getValues();
      var hdrs = vals[0].map(function(h) { return String(h || '').trim().toUpperCase(); });

      // Detectar columnas relevantes
      var colNum = -1, colTotal = -1, colCli = -1, colFecha = -1;
      hdrs.forEach(function(h, i) {
        if (colNum   < 0 && /N[ÚU]MERO|^NUM$|^N[º°]$|FACTURA/.test(h)) colNum   = i;
        if (colTotal < 0 && /TOTAL|IMPORTE|PRECIO|CUOTA|COBRADO/.test(h) && !/DESC/.test(h)) colTotal = i;
        if (colCli   < 0 && /CLIENTE|NOMBRE|ALUMNO|FAMILIA|TITULAR/.test(h)) colCli = i;
        if (colFecha < 0 && /FECHA/.test(h)) colFecha = i;
      });

      if (colTotal < 0) return; // sin columna de importe → ignorar hoja

      for (var i = 1; i < vals.length; i++) {
        var row   = vals[i];
        var total = parseFloat(String(row[colTotal]).replace(',', '.')) || 0;
        if (!total) continue;

        var num = null;
        if (colNum >= 0) {
          var raw = String(row[colNum] || '').replace(/[^\d]/g, '');
          num = raw ? (parseInt(raw) || null) : null;
        }
        var fecha = '';
        if (colFecha >= 0 && row[colFecha]) {
          fecha = row[colFecha] instanceof Date
            ? Utilities.formatDate(row[colFecha], Session.getScriptTimeZone(), 'yyyy-MM-dd')
            : String(row[colFecha]).substring(0, 10);
        }
        result.push({
          hoja:    sheet.getName(),
          numero:  num,
          cliente: colCli >= 0 ? String(row[colCli] || '').trim() : '',
          fecha:   fecha,
          total:   total
        });
      }
    });

    return { ok: true, registros: result, hojas: hojas };
  } catch(e) {
    return { ok: false, error: e.toString() };
  }
}

// ---------------------------------------------------------------------------
//  Importación masiva de facturas históricas (serie ANT)
// ---------------------------------------------------------------------------
function importarFacturasHistoricas_(filas) {
  try {
    var sheet = ss_().getSheetByName('FACTURAS');
    if (!sheet) return { ok: false, error: 'Hoja FACTURAS no encontrada' };

    var hdrs = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    var count = 0;

    filas.forEach(function(fila) {
      var num     = parseInt(fila.numero) || 0;
      var cliente = String(fila.cliente || '').trim();
      var fecha   = String(fila.fecha   || '').trim();
      var total   = parseFloat(fila.total) || 0;
      var driveId = String(fila.driveId  || '').trim();
      var urlDrv  = String(fila.url      || '').trim();
      if (!num || !fecha) return;

      var idFac = 'ANT-' + String(num).padStart(3, '0');

      var row = {};
      row['ID_FACTURA']     = idFac;
      row['FECHA_EXP']      = fecha;
      row['SERIE']          = 'ANT';
      row['NUMERO']         = num;
      row['TOTAL']          = total;
      row['BASE_IMPONIBLE'] = total;
      row['CLIENTE_NOMBRE'] = cliente;
      row['CONCEPTO']       = 'Servicio academia (histórico)';
      row['ESTADO_AEAT']    = 'COBRADA';
      row['TIPO_FACTURA']   = 'ORIGINAL';
      row['TIPO_IMPUESTO']  = 'EXENTO';
      row['CUOTA_IMPUESTO'] = 0;
      row['NOMBRE_EMISOR']  = 'SM ACADEMIA';
      row['NIF_EMISOR']     = '';
      row['HASH_ANTERIOR']  = '';
      row['HASH_ACTUAL']    = '';
      row['URL_PDF_DRIVE']  = urlDrv;

      // Construir fila en el orden de cabeceras existentes
      var newRow = hdrs.map(function(h) {
        return row[h] !== undefined ? row[h] : '';
      });
      // Si URL_PDF_DRIVE no existe en cabeceras, añadir columna
      if (hdrs.indexOf('URL_PDF_DRIVE') === -1 && urlDrv) {
        newRow.push(urlDrv);
      }
      sheet.appendRow(newRow);
      count++;
    });

    return { ok: true, count: count };
  } catch(e) {
    return { ok: false, error: e.toString() };
  }
}



// ===========================================================================
//  DOCUMENTACIÓN LABORAL DEL PERSONAL (DNI, contrato, copia básica, modelo 145, transparencia)
//  Se guarda en Drive (SM Academia / Documentación laboral / <trabajador>) SIN enlace público
//  (son datos personales): solo los ve quien tiene acceso a la cuenta de Drive de la empresa.
// ===========================================================================
var DOCS_LABORALES_ = {
  DNI:          'DNI',
  CONTRATO:     'Contrato laboral',
  COPIA_BASICA: 'Copia básica',
  MODELO_145:   'Modelo 145',
  TRANSPARENCIA:'Documento informativo elementos esenciales'
};

function _nombreTrab_(p) {
  return [String(p.APELLIDOS || '').trim(), String(p.NOMBRE || '').trim()].filter(Boolean).join(', ') || ('ID ' + p.ID_MONITOR);
}
function _carpetaLaboral_(trab) {
  var raiz = _goc_(DriveApp.getRootFolder(), 'SM Academia');
  var docs = _goc_(raiz, 'Documentación laboral');
  return _goc_(docs, _nombreTrab_(trab) + ' (' + trab.ID_MONITOR + ')');
}

// body: { monitorId, tipo, nombre, mime, b64, subidoPor, validar }
function subirDocPersonal_(body) {
  try {
    var tipo = String(body.tipo || '');
    if (!DOCS_LABORALES_[tipo]) return { ok: false, error: 'Tipo de documento no válido' };
    var monitorId = String(body.monitorId || '');
    var b64 = body.b64;
    if (!monitorId || !b64) return { ok: false, error: 'Faltan datos del documento' };
    var mime = String(body.mime || '');
    var permitidos = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
    if (!permitidos[mime]) return { ok: false, error: 'Formato no admitido (usa PDF, JPG o PNG)' };

    var book = ss_();
    var trab = sheetToJSON(book, 'PERSONAL').filter(function(x) { return String(x.ID_MONITOR) === monitorId; })[0];
    if (!trab) return { ok: false, error: 'Trabajador no encontrado' };

    var bytes = Utilities.base64Decode(b64);
    if (bytes.length > 12 * 1024 * 1024) return { ok: false, error: 'El archivo pesa más de 12 MB' };
    var hoy = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    var nombre = DOCS_LABORALES_[tipo] + ' - ' + _nombreTrab_(trab) + ' - ' + hoy + permitidos[mime];
    var archivo = _carpetaLaboral_(trab).createFile(Utilities.newBlob(bytes, mime, nombre));

    var porFirmar = String(body.estado || '') === 'POR_FIRMAR';
    if (porFirmar && mime !== 'application/pdf') return { ok: false, error: 'Para firmar en la app el documento debe ser un PDF' };
    var validar = body.validar === true && !porFirmar;
    var sh = book.getSheetByName('DOCS_PERSONAL');
    if (!sh) return { ok: false, error: 'Falta la hoja DOCS_PERSONAL' };

    // Registro del documento: el archivo ya está en Drive, así que no se pierde por un bloqueo ocupado.
    // Se reintenta la espera y, si sigue ocupado, se escribe igualmente (el ID se calcula bajo la fila libre).
    var lock = LockService.getScriptLock(), got = false;
    for (var intento = 0; intento < 2 && !got; intento++) { try { lock.waitLock(6000); got = true; } catch (eL) { Utilities.sleep(500); } }   // espera corta: el archivo ya está en Drive y no queremos pasar del tiempo máximo
    try {
      var hdr = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
      // El documento anterior del mismo tipo pasa a REEMPLAZADO (el archivo se conserva en Drive)
      if (sh.getLastRow() > 1) {
        var vals = sh.getRange(2, 1, sh.getLastRow() - 1, hdr.length).getValues();
        var iMon = hdr.indexOf('ID_MONITOR'), iTipo = hdr.indexOf('TIPO'), iEst = hdr.indexOf('ESTADO');
        for (var r = 0; r < vals.length; r++) {
          if (String(vals[r][iMon]) === monitorId && String(vals[r][iTipo]) === tipo && String(vals[r][iEst]) !== 'REEMPLAZADO') sh.getRange(r + 2, iEst + 1).setValue('REEMPLAZADO');
        }
      }
      var obj = {
        ID: nextId_(sh, 'DOCS_PERSONAL', hdr), ID_MONITOR: monitorId, TIPO: tipo, ARCHIVO: nombre, ID_DRIVE: archivo.getId(), URL: archivo.getUrl(),
        ESTADO: porFirmar ? 'POR_FIRMAR' : (validar ? 'VALIDADO' : 'SUBIDO'), FECHA_SUBIDA: hoy, SUBIDO_POR: String(body.subidoPor || monitorId),
        VALIDADO_POR: validar ? String(body.subidoPor || '') : '', FECHA_VALIDACION: validar ? hoy : '', NOTAS: '',
        FIRMA_ESTADO: String(body.firmaEstado || ''), FIRMA_DETALLE: String(body.firmaDetalle || ''), FIRMA_ANALIZADO: body.firmaEstado ? hoy : ''
      };
      _appendFilaTexto_(sh, hdr, hdr.map(function(h) { return obj[h] !== undefined ? obj[h] : ''; }));
    } finally { if (got) { try { lock.releaseLock(); } catch (eR) {} } }
    return { ok: true, id: obj.ID, url: archivo.getUrl(), fileId: archivo.getId(), estado: obj.ESTADO, sinBloqueo: !got };
  } catch (e) {
    return { ok: false, error: e.toString() };
  }
}

function _requiereDocs_(p) {
  var hoy = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  if (p.FECHA_BAJA && String(p.FECHA_BAJA).slice(0, 10) <= hoy) return false;   // causó baja
  var r = String(p.REQUIERE_DOCS || '').toUpperCase();
  if (r.indexOf('S') === 0) return true;
  if (r.indexOf('N') === 0) return false;
  return ['MONITOR', 'ENTRENADOR', 'COORDINADOR'].indexOf(String(p.ROL || '').toUpperCase()) >= 0;
}


// ---------------------------------------------------------------------------
//  Escaneo automático de la carpeta CONTRATOS (SM EXTRAESCOLARES / CONTRATOS / <nombre trabajador>)
//  Clasifica por el nombre del archivo y lo registra en DOCS_PERSONAL (estado SUBIDO: queda por validar).
// ---------------------------------------------------------------------------
var DRIVE_CONTRATOS_ = '1XZVvz-j2BUQ013SQnxz6Md2K2Sa6dOaJ';

function _normNom_(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
}
function _simNombre_(a, b) {
  var A = _normNom_(a).split(' ').filter(Boolean), B = _normNom_(b).split(' ').filter(Boolean);
  if (!A.length || !B.length) return 0;
  var inter = A.filter(function(x) { return B.indexOf(x) >= 0; }).length;
  return inter / (A.length + B.length - inter);
}
function _clasificarDocLaboral_(nombre) {
  var n = _normNom_(nombre);
  if (/COPIA BASIC/.test(n))                    return 'COPIA_BASICA';
  if (/MODELO 145|MODELO145/.test(n))           return 'MODELO_145';
  if (/ELEMENTOS ESENCIALES|DOCUMENTO INFORMATIVO/.test(n)) return 'TRANSPARENCIA';
  if (/^CONTRATO|CONTRATO DE TRABAJO/.test(n))  return 'CONTRATO';
  if (/(^| )(DNI|NIE)( |$)|DOCUMENTO NACIONAL/.test(n)) return 'DNI';
  return '';
}

function escanearDocsPersonal_() {
  try {
    var book = ss_();
    var trabs = sheetToJSON(book, 'PERSONAL').filter(function(p) { return _requiereDocs_(p) && String(p.ACTIVO || 'SÍ').toUpperCase().indexOf('N') !== 0; });
    var sh = book.getSheetByName('DOCS_PERSONAL');
    if (!sh) return { ok: false, error: 'Falta la hoja DOCS_PERSONAL' };
    var hdr = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    var filas = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, hdr.length).getValues() : [];
    var col = function(n) { return hdr.indexOf(n); };
    var yaFicheros = {}, vigente = {};
    filas.forEach(function(r, i) {
      yaFicheros[String(r[col('ID_DRIVE')])] = true;
      if (String(r[col('ESTADO')]) !== 'REEMPLAZADO') vigente[r[col('ID_MONITOR')] + '|' + r[col('TIPO')]] = { estado: String(r[col('ESTADO')]), fila: i + 2 };
    });

    var candidatos = {};      // monitorId|tipo -> [{file}]
    var sinCoincidir = [];
    var carpetas = DriveApp.getFolderById(DRIVE_CONTRATOS_).getFolders();
    while (carpetas.hasNext()) {
      var c = carpetas.next();
      var mejor = null, mejorS = 0;
      trabs.forEach(function(t) {
        var s = _simNombre_(c.getName(), [t.NOMBRE, t.APELLIDOS].join(' '));
        if (s > mejorS) { mejorS = s; mejor = t; }
      });
      if (!mejor || mejorS < 0.75) { sinCoincidir.push(c.getName()); continue; }
      (function recorre(carpeta) {
        var fs = carpeta.getFiles();
        while (fs.hasNext()) {
          var f = fs.next(), mt = f.getMimeType();
          if (!(mt === 'application/pdf' || mt.indexOf('image/') === 0)) continue;
          var tipo = _clasificarDocLaboral_(f.getName());
          if (!tipo) continue;
          (candidatos[mejor.ID_MONITOR + '|' + tipo] = candidatos[mejor.ID_MONITOR + '|' + tipo] || []).push(f);
        }
        var ds = carpeta.getFolders(); while (ds.hasNext()) recorre(ds.next());
      })(c);
    }

    var base = parseInt(String(nextId_(sh, 'DOCS_PERSONAL', hdr)).replace('DP-', ''), 10) || 1;
    var hoy = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    var nuevas = [], nuevos = [];
    Object.keys(candidatos).forEach(function(k) {
      var lista = candidatos[k].filter(function(f) { return !yaFicheros[f.getId()]; });
      if (!lista.length) return;
      var v = vigente[k];
      if (v && (v.estado === 'SUBIDO' || v.estado === 'VALIDADO' || v.estado === 'NO_APLICA')) return;   // ya tiene uno válido
      lista.sort(function(a, b) { return b.getDateCreated() - a.getDateCreated(); });
      var f = lista[0], p = k.split('|');
      if (v) sh.getRange(v.fila, col('ESTADO') + 1).setValue('REEMPLAZADO');
      var o = { ID: 'DP-' + (base + nuevas.length < 10 ? '00' : base + nuevas.length < 100 ? '0' : '') + (base + nuevas.length), ID_MONITOR: p[0], TIPO: p[1], ARCHIVO: f.getName(), ID_DRIVE: f.getId(), URL: f.getUrl(),
        ESTADO: 'SUBIDO', FECHA_SUBIDA: hoy, SUBIDO_POR: 'auto', VALIDADO_POR: '', FECHA_VALIDACION: '',
        NOTAS: 'Detectado en CONTRATOS' + (lista.length > 1 ? ' (hay ' + (lista.length - 1) + ' archivo/s más del mismo tipo)' : '') };
      nuevas.push(hdr.map(function(h) { return o[h] !== undefined ? o[h] : ''; }));
      nuevos.push(o.ARCHIVO);
    });
    if (nuevas.length) sh.getRange(sh.getLastRow() + 1, 1, nuevas.length, hdr.length).setValues(nuevas);
    return { ok: true, nuevos: nuevas.length, archivos: nuevos.slice(0, 20), sinCoincidir: sinCoincidir };
  } catch (e) {
    return { ok: false, error: e.toString() };
  }
}


// ---------------------------------------------------------------------------
//  Firma manuscrita guardada de cada persona (FIRMAS_GUARDADAS): se dibuja una vez y se reutiliza en
//  todos los documentos y dispositivos. No forma parte de GET_ALL (no se reparte a todos los usuarios).
// ---------------------------------------------------------------------------
function guardarFirma_(body) {
  try {
    var id = String(body.monitorId || ''); var img = String(body.img || '');
    if (!id) return { ok: false, error: 'Falta el trabajador' };
    if (img.length > 48000) return { ok: false, error: 'La firma es demasiado grande' };
    if (img && img.indexOf('data:image/png;base64,') !== 0) return { ok: false, error: 'Formato de firma no válido' };
    var sh = ss_().getSheetByName('FIRMAS_GUARDADAS'); if (!sh) return { ok: false, error: 'Falta la hoja FIRMAS_GUARDADAS' };
    var hoy = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    var ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues() : [];
    for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) { sh.getRange(i + 2, 2, 1, 2).setValues([[img, hoy]]); return { ok: true }; }
    sh.getRange(sh.getLastRow() + 1, 1, 1, 3).setValues([[id, img, hoy]]);
    return { ok: true };
  } catch (e) { return { ok: false, error: e.toString() }; }
}
function obtenerFirma_(body) {
  try {
    var id = String(body.monitorId || ''); var sh = ss_().getSheetByName('FIRMAS_GUARDADAS');
    if (!id || !sh || sh.getLastRow() < 2) return { ok: true, img: '' };
    var v = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
    for (var i = 0; i < v.length; i++) if (String(v[i][0]) === id) return { ok: true, img: String(v[i][1] || '') };
    return { ok: true, img: '' };
  } catch (e) { return { ok: false, error: e.toString() }; }
}

// body: { email, incluirZip, enlacePublico }. Solo se envía si TODOS los trabajadores están completos.
function enviarDocsLaboralesAsesoria_(body) {
  try {
    var book = ss_();
    var trabs = sheetToJSON(book, 'PERSONAL').filter(function(p) {
      var act = String(p.ACTIVO || 'SÍ').toUpperCase();
      return _requiereDocs_(p) && act.indexOf('N') !== 0;
    });
    if (!trabs.length) return { ok: false, error: 'No hay trabajadores a los que se les exija documentación' };
    var vigentes = sheetToJSON(book, 'DOCS_PERSONAL').filter(function(d) { return String(d.ESTADO) !== 'REEMPLAZADO'; });

    var faltan = [];
    var elegidos = {};   // monitorId -> tipo -> fila
    trabs.forEach(function(t) {
      Object.keys(DOCS_LABORALES_).forEach(function(tipo) {
        var d = vigentes.filter(function(x) { return String(x.ID_MONITOR) === String(t.ID_MONITOR) && String(x.TIPO) === tipo; }).pop();
        var ok = d && (String(d.ESTADO) === 'VALIDADO' || String(d.ESTADO) === 'NO_APLICA');
        if (!ok) faltan.push(_nombreTrab_(t) + ': ' + DOCS_LABORALES_[tipo] + (d ? ' (sin validar)' : ' (falta)'));
        else { (elegidos[t.ID_MONITOR] = elegidos[t.ID_MONITOR] || {})[tipo] = d; }
      });
    });
    if (faltan.length) return { ok: false, error: 'Todavía no está toda la documentación completa y validada', faltan: faltan };

    var tz  = Session.getScriptTimeZone();
    var hoy = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
    var raiz  = _goc_(DriveApp.getRootFolder(), 'SM Academia');
    var dest  = _goc_(_goc_(_goc_(raiz, 'Envíos asesoría'), 'Documentación laboral'), hoy);
    var fi = dest.getFiles();   while (fi.hasNext()) fi.next().setTrashed(true);
    var di = dest.getFolders(); while (di.hasNext()) di.next().setTrashed(true);

    var blobs = [], lineas = [['Trabajador', 'DNI', 'Documento', 'Estado', 'Archivo'].map(_csvEsc_).join(';')];
    var nCopias = 0, errores = [];
    trabs.forEach(function(t) {
      var carpeta = _goc_(dest, _nombreTrab_(t));
      Object.keys(DOCS_LABORALES_).forEach(function(tipo) {
        var d = elegidos[t.ID_MONITOR][tipo];
        if (String(d.ESTADO) === 'NO_APLICA') { lineas.push([_nombreTrab_(t), t.DNI, DOCS_LABORALES_[tipo], 'NO APLICA', d.NOTAS].map(_csvEsc_).join(';')); return; }
        try {
          var f = DriveApp.getFileById(d.ID_DRIVE);
          var copia = f.makeCopy(d.ARCHIVO, carpeta);
          nCopias++;
          if (body.incluirZip) blobs.push(f.getBlob().setName(_nombreTrab_(t) + '/' + d.ARCHIVO));
          lineas.push([_nombreTrab_(t), t.DNI, DOCS_LABORALES_[tipo], d.ESTADO, d.ARCHIVO].map(_csvEsc_).join(';'));
        } catch (e) { errores.push(_nombreTrab_(t) + ' · ' + DOCS_LABORALES_[tipo] + ': ' + e.message); }
      });
    });
    // Protocolos firmados (PDF generado al firmar), si existen
    var nProt = 0;
    var firmas = sheetToJSON(book, 'FIRMAS_PROTOCOLO');
    firmas.forEach(function(f) {
      if (!f.PDF_ID) return;
      var t = trabs.filter(function(x) { return String(x.ID_MONITOR) === String(f.ID_MONITOR); })[0];
      if (!t) return;
      try {
        var sub = _goc_(_goc_(dest, _nombreTrab_(t)), 'Protocolos firmados');
        DriveApp.getFileById(f.PDF_ID).makeCopy((f.TITULO_DOC || f.DOC_ID) + '.pdf', sub);
        nProt++;
      } catch (e) { errores.push('Protocolo ' + (f.TITULO_DOC || f.DOC_ID) + ': ' + e.message); }
    });
    dest.createFile('indice_documentacion_laboral_' + hoy + '.csv', '\ufeff' + lineas.join('\r\n'), 'text/csv');

    var zipUrl = '';
    if (body.incluirZip && blobs.length) {
      try { zipUrl = dest.createFile(Utilities.zip(blobs, 'Documentacion-laboral-' + hoy + '.zip')).getUrl(); }
      catch (e) { errores.push('ZIP no generado (demasiado grande): ' + e.message); }
    }

    var res = { ok: true, url: dest.getUrl(), zipUrl: zipUrl, trabajadores: trabs.length, documentos: nCopias, protocolos: nProt, errores: errores, compartido: false };
    var email = String(body.email || EMAIL_EMPRESA.asesoria).trim();
    try { dest.addViewer(email); res.compartido = 'persona'; }
    catch (e) {
      if (!body.enlacePublico) return { ok: false, necesitaEnlacePublico: true, url: dest.getUrl(),
        error: 'No se pudo compartir con ' + email + ' (puede que no sea una cuenta de Google). ¿Compartir con cualquiera que tenga el enlace? Son datos personales (DNI, contratos).' };
      dest.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      res.compartido = 'enlace';
    }
    MailApp.sendEmail({
      to: email, replyTo: EMAIL_EMPRESA.direccion, name: 'SM Academia',
      subject: 'SM Academia — Documentación laboral del personal (' + hoy + ')',
      body: 'Hola,\n\nOs enviamos la documentación laboral completa del personal de SM Academia para su presentación y custodia:\n\n' + dest.getUrl()
        + (zipUrl ? '\n\nTambién hay un ZIP con todo: ' + zipUrl : '') + '\n\n'
        + '• Trabajadores: ' + trabs.length + '\n• Documentos: ' + nCopias + ' (DNI, contrato, copia básica, modelo 145 e información de condiciones de trabajo)\n'
        + (nProt ? '• Protocolos firmados: ' + nProt + '\n' : '')
        + '\nContiene datos personales: ruego tratarlo con la confidencialidad debida.\n\nUn saludo,\nSM Academia'
    });
    res.enviado = email;
    return res;
  } catch (e) {
    return { ok: false, error: e.toString() };
  }
}

// ===========================================================================
//  DOCUMENTACIÓN DE GASTOS PARA LA ASESORÍA
//  Flujo: foto/PDF a Drive (carpeta PROOVEDORES FACTURAS/<proveedor>) → la app escanea la
//  carpeta, lee los datos con la API de Claude y los vincula a movimientos del banco → cada
//  trimestre se prepara una carpeta compartida con la asesoría + índice y se avisa por email.
//  La clave se guarda en Propiedades del script: ANTHROPIC_API_KEY (no va en el código).
// ===========================================================================
var DOCS_MODELO_LECTURA_ = 'claude-haiku-5-5'; // el más barato: leer facturas no necesita más (≈0,0003 € por documento)

function _docsSheet_() {
  var sh = ss_().getSheetByName('DOCS_GASTO');
  if (!sh) throw new Error('Falta la hoja DOCS_GASTO');
  return sh;
}
function _docsHdr_(sh) {
  return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function(h) { return String(h).trim(); });
}
function _fmtDG_(n) { return 'DG-' + (n < 10 ? '00' + n : n < 100 ? '0' + n : String(n)); }

// Recorre la carpeta de proveedores y da de alta en DOCS_GASTO los archivos nuevos
function escanearDocsGasto_() {
  try {
    var sh  = _docsSheet_();
    var hdr = _docsHdr_(sh);
    var iDrive = hdr.indexOf('ID_DRIVE');
    var vistos = {};
    if (sh.getLastRow() > 1) {
      sh.getRange(2, iDrive + 1, sh.getLastRow() - 1, 1).getValues().forEach(function(r) { vistos[String(r[0])] = true; });
    }
    var base = parseInt(String(nextId_(sh, 'DOCS_GASTO', hdr)).replace('DG-', ''), 10) || 1;
    var hoy  = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    var filas = [];

    (function recorre(carpeta, nombre) {
      var fs = carpeta.getFiles();
      while (fs.hasNext()) {
        var f  = fs.next();
        var mt = f.getMimeType();
        if (!(mt === 'application/pdf' || mt.indexOf('image/') === 0)) continue;
        if (vistos[f.getId()]) continue;
        var o = { ID: _fmtDG_(base + filas.length), ID_DRIVE: f.getId(), ARCHIVO: f.getName(), CARPETA: nombre,
                  URL: f.getUrl(), ESTADO: 'NUEVO', FECHA_ALTA: hoy };
        filas.push(hdr.map(function(h) { return o[h] !== undefined ? o[h] : ''; }));
      }
      var ds = carpeta.getFolders();
      while (ds.hasNext()) { var d = ds.next(); recorre(d, d.getName()); }
    })(DriveApp.getFolderById(DRIVE_FAC_RECIBIDAS_), '');

    if (filas.length) {
      sh.getRange(sh.getLastRow() + 1, 1, filas.length, hdr.length).setValues(filas);
    }
    return { ok: true, nuevos: filas.length };
  } catch (e) {
    return { ok: false, error: e.toString() };
  }
}

function _trimDe_(fecha) {
  var m = String(fecha || '').match(/^(\d{4})-(\d{2})/);
  return m ? m[1] + '-T' + (Math.floor((parseInt(m[2], 10) - 1) / 3) + 1) : '';
}

// Lee un documento de Drive con la API de Claude y rellena sus datos (queda en estado LEIDO)
function leerDocGasto_(id) {
  try {
    var key = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY');
    if (!key) return { ok: false, error: 'Falta la propiedad ANTHROPIC_API_KEY (Configuración del proyecto → Propiedades del script)' };
    var sh  = _docsSheet_();
    var hdr = _docsHdr_(sh);
    var ids = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 1).getValues();
    var fila = -1;
    for (var i = 0; i < ids.length; i++) { if (String(ids[i][0]) === String(id)) { fila = i + 2; break; } }
    if (fila < 0) return { ok: false, error: 'Documento no encontrado: ' + id };
    var reg = {};
    sh.getRange(fila, 1, 1, hdr.length).getValues()[0].forEach(function(v, j) { reg[hdr[j]] = v; });

    var set = function(o) {
      Object.keys(o).forEach(function(k) { var c = hdr.indexOf(k); if (c >= 0) sh.getRange(fila, c + 1).setValue(o[k]); });
    };
    var file = DriveApp.getFileById(reg.ID_DRIVE);
    var blob = file.getBlob();
    var mt   = blob.getContentType();
    var bytes = blob.getBytes();
    var okImg = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    var bloque;
    if (mt === 'application/pdf') {
      bloque = { type: 'document', source: { type: 'base64', media_type: mt, data: Utilities.base64Encode(bytes) } };
    } else if (okImg.indexOf(mt) >= 0) {
      if (bytes.length > 5 * 1024 * 1024) { set({ ERROR_LECTURA: 'Imagen de más de 5 MB: reduce su tamaño o sube un PDF' }); return { ok: false, error: 'Imagen demasiado grande' }; }
      bloque = { type: 'image', source: { type: 'base64', media_type: mt, data: Utilities.base64Encode(bytes) } };
    } else {
      set({ ERROR_LECTURA: 'Formato no admitido (' + mt + '). Sube JPG, PNG o PDF' });
      return { ok: false, error: 'Formato no admitido: ' + mt };
    }

    var prompt = 'Eres un asistente contable español. Lee este documento y responde SOLO con un objeto JSON (sin texto fuera de él) con estas claves: '
      + 'tipo_doc (FACTURA, TICKET, RECIBO, JUSTIFICANTE_PAGO, MODELO_TRIBUTARIO, SEGURIDAD_SOCIAL, EMBARGO u OTRO), '
      + 'proveedor (razón social de quien emite el documento), nif (NIF/CIF del emisor), num_doc (número de factura o documento), '
      + 'fecha_doc (YYYY-MM-DD; fecha de emisión), base (base imponible, número), iva (importe de IVA/IGIC, número), '
      + 'total (importe total, número con punto decimal), '
      + 'categoria (MATERIAL, ALQUILER, SEGURO, TRANSPORTE, PUBLICIDAD, SUMINISTROS, SERVICIOS, IMPUESTOS, SEG_SOCIAL, EMBARGO u OTROS), '
      + 'notas (opcional: si el receptor no es SM Academia / Antonio Samuel Martín Rivera, o si algo no se lee bien). '
      + 'Si un dato no aparece usa null. No inventes datos.';
    var resp = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      payload: JSON.stringify({ model: DOCS_MODELO_LECTURA_, max_tokens: 1500, thinking: { type: 'disabled' },
        messages: [{ role: 'user', content: [bloque, { type: 'text', text: prompt }] }] })
    });
    var cod = resp.getResponseCode();
    var txt = resp.getContentText();
    if (cod !== 200) { set({ ERROR_LECTURA: 'API ' + cod + ': ' + txt.slice(0, 200) }); return { ok: false, error: 'API ' + cod }; }
    var salida = JSON.parse(txt);
    var t = (salida.content && salida.content[0] && salida.content[0].text) || '';
    var ini = t.indexOf('{'), fin = t.lastIndexOf('}');
    if (ini < 0 || fin < ini) { set({ ERROR_LECTURA: 'Respuesta sin datos' }); return { ok: false, error: 'Respuesta sin datos' }; }
    var d = JSON.parse(t.slice(ini, fin + 1));
    var num = function(v) { if (v === null || v === undefined || v === '') return ''; var n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? '' : n; };
    var cambios = {
      TIPO_DOC: d.tipo_doc || '', PROVEEDOR: d.proveedor || reg.CARPETA || '', NIF: d.nif || '', NUM_DOC: d.num_doc || '',
      FECHA_DOC: d.fecha_doc || '', BASE: num(d.base), IVA: num(d.iva), TOTAL: num(d.total), CATEGORIA: d.categoria || '',
      TRIMESTRE: _trimDe_(d.fecha_doc), ERROR_LECTURA: '', NOTAS: d.notas || reg.NOTAS || '',
    };
    if (String(reg.ESTADO) !== 'CONFIRMADO') cambios.ESTADO = 'LEIDO';
    set(cambios);
    return { ok: true, id: id, datos: cambios };
  } catch (e) {
    return { ok: false, error: e.toString() };
  }
}

function _csvEsc_(v) {
  var s = String(v === null || v === undefined ? '' : v).replace(/"/g, '""');
  return '"' + s + '"';
}
function _slug_(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'SIN-NOMBRE';
}

// Prepara la carpeta trimestral para la asesoría (copias ordenadas + índices), la comparte y avisa por email.
// p: { anyo, trimestre, enviar, email, enlacePublico }
function prepararEnvioAsesoria_(p) {
  try {
    var anyo = parseInt(p.anyo, 10), tr = parseInt(p.trimestre, 10);
    if (!anyo || !(tr >= 1 && tr <= 4)) return { ok: false, error: 'Periodo no válido' };
    var tz = Session.getScriptTimeZone();
    var desde = Utilities.formatDate(new Date(anyo, (tr - 1) * 3, 1), tz, 'yyyy-MM-dd');
    var hasta = Utilities.formatDate(new Date(anyo, tr * 3, 0), tz, 'yyyy-MM-dd');
    var book  = ss_();
    var enRango = function(f) { f = String(f || '').slice(0, 10); return f >= desde && f <= hasta; };

    var docs  = sheetToJSON(book, 'DOCS_GASTO').filter(function(d) { return String(d.ESTADO) === 'CONFIRMADO' && enRango(d.FECHA_DOC); });
    var pend  = sheetToJSON(book, 'DOCS_GASTO').filter(function(d) { return String(d.ESTADO) !== 'CONFIRMADO' && String(d.ESTADO) !== 'DESCARTADO'; }).length;
    var banco = sheetToJSON(book, 'BANCO_HISTORICO').filter(function(r) { return String(r.TIPO) === 'G' && enRango(r.FECHA); });
    var vinc  = {};
    docs.forEach(function(d) { if (d.ID_BANCO) vinc[String(d.ID_BANCO)] = true; });
    var sinDoc = banco.filter(function(r) { return !vinc[String(r.ID)]; });

    var raiz  = DriveApp.getFolderById(DRIVE_SM_ROOT_);
    var envios = _goc_(raiz, 'Envíos asesoría');
    var dest  = _goc_(envios, anyo + '-T' + tr);
    // Se regenera: se vacía lo generado antes (son solo copias)
    var fi = dest.getFiles();   while (fi.hasNext()) fi.next().setTrashed(true);
    var di = dest.getFolders(); while (di.hasNext()) di.next().setTrashed(true);

    var fRec = _goc_(dest, '1 · Facturas recibidas (gastos)');
    var fImp = _goc_(dest, '2 · Impuestos, Seguridad Social y embargos');
    var fEmi = _goc_(dest, '3 · Facturas emitidas');
    var fInd = _goc_(dest, '0 · Índices');

    var cats = { IMPUESTOS: 1, SEG_SOCIAL: 1, EMBARGO: 1 }, tipos = { MODELO_TRIBUTARIO: 1, SEGURIDAD_SOCIAL: 1, EMBARGO: 1 };
    var copiados = 0, errores = [];
    var porProv = {};
    docs.forEach(function(d) {
      try {
        var f   = DriveApp.getFileById(d.ID_DRIVE);
        var ext = (String(d.ARCHIVO).match(/\.[A-Za-z0-9]+$/) || [''])[0];
        var nombre = String(d.FECHA_DOC).slice(0, 10) + '_' + _slug_(d.PROVEEDOR) + '_' + String(d.TOTAL).replace('.', ',') + (d.NUM_DOC ? '_' + _slug_(d.NUM_DOC) : '') + ext;
        var esImp = tipos[d.TIPO_DOC] || cats[d.CATEGORIA];
        var carpeta = esImp ? fImp : (porProv[d.PROVEEDOR] = porProv[d.PROVEEDOR] || _goc_(fRec, _slug_(d.PROVEEDOR)));
        f.makeCopy(nombre, carpeta);
        copiados++;
      } catch (e) { errores.push((d.ARCHIVO || d.ID) + ': ' + e.message); }
    });

    // Facturas emitidas del periodo (PDF en la carpeta FACTURAS)
    var emitidas = 0;
    var ef = DriveApp.getFolderById(DRIVE_FAC_EMITIDAS_).getFiles();
    while (ef.hasNext()) {
      var x = ef.next();
      var cr = Utilities.formatDate(x.getDateCreated(), tz, 'yyyy-MM-dd');
      if (enRango(cr) && x.getMimeType() === 'application/pdf') { x.makeCopy(x.getName(), fEmi); emitidas++; }
    }

    // Índices CSV (separador ;, con BOM para Excel)
    var bom = '\ufeff';
    var l1 = [['Fecha', 'Proveedor', 'NIF', 'Nº documento', 'Base', 'IVA', 'Total', 'Categoría', 'Tipo', 'Movimiento banco', 'Archivo'].map(_csvEsc_).join(';')];
    docs.sort(function(a, b) { return String(a.FECHA_DOC).localeCompare(String(b.FECHA_DOC)); }).forEach(function(d) {
      l1.push([d.FECHA_DOC, d.PROVEEDOR, d.NIF, d.NUM_DOC, d.BASE, d.IVA, d.TOTAL, d.CATEGORIA, d.TIPO_DOC, d.ID_BANCO || 'SIN VINCULAR', d.ARCHIVO].map(_csvEsc_).join(';'));
    });
    fInd.createFile('indice_documentos_' + anyo + '-T' + tr + '.csv', bom + l1.join('\r\n'), 'text/csv');
    var l2 = [['Fecha', 'Concepto', 'Importe', 'Categoría'].map(_csvEsc_).join(';')];
    sinDoc.forEach(function(r) { l2.push([r.FECHA, r.CONCEPTO, r.IMPORTE, r['CATEGORÍA'] || r.CATEGORIA || ''].map(_csvEsc_).join(';')); });
    fInd.createFile('movimientos_banco_sin_justificante_' + anyo + '-T' + tr + '.csv', bom + l2.join('\r\n'), 'text/csv');

    var res = { ok: true, url: dest.getUrl(), documentos: copiados, emitidas: emitidas, sinJustificante: sinDoc.length,
                pendientesDeConfirmar: pend, errores: errores, periodo: anyo + '-T' + tr, compartido: false };

    if (p.enviar) {
      var email = String(p.email || EMAIL_EMPRESA.asesoria).trim();
      try {
        dest.addViewer(email);
        res.compartido = 'persona';
      } catch (e) {
        if (!p.enlacePublico) return { ok: false, necesitaEnlacePublico: true, url: dest.getUrl(),
          error: 'No se pudo compartir con ' + email + ' (puede que no sea una cuenta de Google). ¿Compartir con cualquiera que tenga el enlace?' };
        dest.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        res.compartido = 'enlace';
      }
      MailApp.sendEmail({
        to: email, replyTo: EMAIL_EMPRESA.direccion, name: 'SM Academia',
        subject: 'SM Academia — Documentación ' + anyo + ' T' + tr + ' (gastos, impuestos e ingresos)',
        body: 'Hola,\n\nTenéis disponible la documentación del ' + tr + 'º trimestre de ' + anyo + ' de SM Academia en esta carpeta de Drive:\n\n' + dest.getUrl() + '\n\n'
          + '• Facturas recibidas (gastos), por proveedor: ' + copiados + ' documentos\n'
          + '• Facturas emitidas: ' + emitidas + '\n'
          + '• En "0 · Índices" está el listado de documentos y los movimientos del banco todavía sin justificante (' + sinDoc.length + ').\n\n'
          + 'Cualquier duda o documento que falte, escribidnos.\n\nUn saludo,\nSM Academia'
      });
      res.enviado = email;
    }
    return res;
  } catch (e) {
    return { ok: false, error: e.toString() };
  }
}

// ===========================================================================
//  ENVÍO DE DOCUMENTACIÓN A ASESORÍA
// ===========================================================================
function enviarDocsAsesoria_() {
  var book   = ss_();
  var firmas = sheetToJSON(book, 'FIRMAS_PROTOCOLO');
  var conPdf = firmas.filter(function(f) { return f.PDF_ID; });

  if (!conPdf.length) return { ok: false, error: 'No hay documentos firmados con PDF generado' };

  var attachments = [];
  var resumen     = [];
  conPdf.forEach(function(f) {
    try {
      var blob = DriveApp.getFileById(f.PDF_ID).getBlob();
      blob.setName((f.TITULO_DOC || f.DOC_ID) + ' — ' + (f.NOMBRE || '') + '.pdf');
      attachments.push(blob);
      resumen.push('• ' + (f.NOMBRE || '—') + ' · ' + (f.TITULO_DOC || f.DOC_ID) + ' · ' + (f.FECHA || ''));
    } catch(e) {
      Logger.log('Error adjuntando ' + f.PDF_ID + ': ' + e.message);
    }
  });

  if (!attachments.length) return { ok: false, error: 'No se pudieron obtener los archivos PDF' };

  var asunto  = 'SM Academia — Protocolos firmados por el equipo';
  var cuerpo  = 'Se adjuntan los protocolos firmados digitalmente por el equipo de SM Academia Sports & Football.\n\n'
    + resumen.join('\n') + '\n\n'
    + 'Total adjuntos: ' + attachments.length + '\n'
    + 'Enviado: ' + new Date().toLocaleDateString('es-ES');

  MailApp.sendEmail({
    to:          EMAIL_EMPRESA.asesoria,
    replyTo:     EMAIL_EMPRESA.direccion,
    name:        'SM Academia',
    subject:     asunto,
    body:        cuerpo,
    attachments: attachments,
  });

  return { ok: true, enviados: attachments.length };
}

// ===========================================================================
//  PDF personal: obtener bytes y guardar firmado
// ===========================================================================
function obtenerPdfB64_(fileId) {
  try {
    var file  = DriveApp.getFileById(fileId);
    var bytes = file.getBlob().getBytes();
    return { ok: true, b64: Utilities.base64Encode(bytes), nombre: file.getName() };
  } catch(e) {
    return { ok: false, error: e.toString() };
  }
}

function guardarPdfFirmadoPersonal_(body) {
  try {
    var bytes  = Utilities.base64Decode(body.pdfB64);
    var nombre = String(body.nombre || 'documento_firmado').replace(/\.pdf$/i,'') + '_FIRMADO.pdf';
    var blob   = Utilities.newBlob(bytes, 'application/pdf', nombre);
    var folder = _carpetaFirmados_();
    var file   = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return { ok: true, url: file.getUrl(), fileId: file.getId(), nombre: nombre };
  } catch(e) {
    return { ok: false, error: e.toString() };
  }
}

function generarContratoAmpa_(body) {
  try {
    var templateDocId = String(body.templateDocId || '').trim();
    var nombre        = String(body.nombre        || '').trim();
    var titulo        = String(body.titulo        || 'Contrato AMPA');

    if (!templateDocId) return { ok: false, error: 'Falta templateDocId' };
    if (!nombre)        return { ok: false, error: 'Falta el nombre del responsable' };

    var templateFile = DriveApp.getFileById(templateDocId);
    var copy         = templateFile.makeCopy(titulo + ' - ' + nombre);

    var doc = DocumentApp.openById(copy.getId());
    doc.getBody().replaceText('\\{\\{NOMBRE_RESPONSABLE\\}\\}', nombre);
    doc.saveAndClose();

    var pdfBlob = copy.getAs('application/pdf').setName(titulo + '.pdf');

    function getOrCreate(parent, folderName) {
      var it = parent.getFoldersByName(folderName);
      return it.hasNext() ? it.next() : parent.createFolder(folderName);
    }
    var fRoot   = getOrCreate(DriveApp.getRootFolder(), 'SM Academia');
    var fAmpa   = getOrCreate(fRoot, 'Contratos AMPA');
    var pdfFile = fAmpa.createFile(pdfBlob);
    pdfFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    copy.setTrashed(true);

    return { ok: true, fileId: pdfFile.getId(), nombre: nombre };
  } catch(e) {
    return { ok: false, error: e.message };
  }
}

function subirCNDS_(body) {
  try {
    var pdfB64    = body.pdfB64;
    var nombre    = String(body.nombre || 'CNDS.pdf');
    var monitorId = String(body.monitorId || '');

    if (!pdfB64)    return { ok: false, error: 'Falta el contenido del PDF' };
    if (!monitorId) return { ok: false, error: 'Falta el ID del monitor' };

    var book     = ss_();
    var personal = sheetToJSON(book, 'PERSONAL');
    var monitor  = personal.find(function(p) { return String(p.ID_MONITOR) === monitorId; });
    if (!monitor) return { ok: false, error: 'Monitor no encontrado (ID: ' + monitorId + ')' };

    var nombreCompleto = [monitor.NOMBRE, monitor.APELLIDOS].filter(Boolean).join(' ').trim();

    function getOrCreate(parent, folderName) {
      var it = parent.getFoldersByName(folderName);
      return it.hasNext() ? it.next() : parent.createFolder(folderName);
    }
    var fSMAcademia = getOrCreate(DriveApp.getRootFolder(), 'SM Academia');
    var fExtra      = getOrCreate(fSMAcademia,  'SM Extraescolares');
    var fContratos  = getOrCreate(fExtra,        'Contratos');
    var fMonitor    = getOrCreate(fContratos,    nombreCompleto);

    var bytes  = Utilities.base64Decode(pdfB64);
    var blob   = Utilities.newBlob(bytes, 'application/pdf', nombre);
    var file   = fMonitor.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    var url    = file.getUrl();
    var titulo = nombre.replace(/\.pdf$/i, '').replace(/_/g, ' ');

    var oldDocs = String(monitor.DOCS_DRIVE || '').trim();
    var newDocs = oldDocs ? oldDocs + ';;' + titulo + '|' + url : titulo + '|' + url;

    updateRow('PERSONAL', monitorId, { DOCS_DRIVE: newDocs });

    return { ok: true, url: url, fileId: file.getId(), nombre: nombre, titulo: titulo };
  } catch(e) {
    return { ok: false, error: e.toString() };
  }
}

// ===========================================================================
//  NÓMINAS — PROXY DE DESCARGA Y SUBIDA DE PDF
// ===========================================================================
function getNominaPdf_(fileId) {
  if (!fileId) return { ok: false, error: 'fileId requerido' };
  try {
    var file = DriveApp.getFileById(fileId);
    var blob = file.getBlob();
    return {
      ok:       true,
      nombre:   file.getName(),
      mimeType: blob.getContentType() || 'application/pdf',
      data:     Utilities.base64Encode(blob.getBytes())
    };
  } catch(e) {
    return { ok: false, error: 'Archivo no accesible: ' + e.message };
  }
}

function subirNominaPdf_(body) {
  var base64     = body.base64;
  var fileName   = body.fileName   || 'nomina.pdf';
  if (!base64) return { ok: false, error: 'base64 requerido' };
  try {
    var bytes  = Utilities.base64Decode(base64);
    var blob   = Utilities.newBlob(bytes, MimeType.PDF, fileName);
    var folder = _carpetaNominas_();
    var file   = folder.createFile(blob);
    return { ok: true, fileId: file.getId(), url: file.getUrl() };
  } catch(e) {
    return { ok: false, error: e.message };
  }
}

function _carpetaNominas_() {
  var name = 'SM Academia — Nóminas';
  var it   = DriveApp.getFoldersByName(name);
  return it.hasNext() ? it.next() : DriveApp.createFolder(name);
}

// ---------------------------------------------------------------------------
// Avisos de nóminas por email
// ---------------------------------------------------------------------------
function enviarAvisosNominas_(body) {
  var avisos = body.avisos || [];
  if (!avisos.length) return { ok: true, enviados: 0 };
  var APP_URL = 'https://smacademia.github.io/smAPP360/';
  var enviados = 0, errores = [];
  for (var i = 0; i < avisos.length; i++) {
    var a = avisos[i];
    if (!a.email) continue;
    try {
      var nombre = a.nombre || 'Trabajadora';
      var mes    = (a.mes || '').charAt(0).toUpperCase() + (a.mes || '').slice(1);
      var anyo   = a.anyo || '';
      var asunto = 'Nómina de ' + mes + ' ' + anyo + ' disponible — SM Academia';
      var html   =
        '<div style="font-family:sans-serif;max-width:520px;margin:0 auto">' +
        '<p>Hola <strong>' + nombre + '</strong>,</p>' +
        '<p>Ya está disponible tu nómina de <strong>' + mes + ' ' + anyo + '</strong>.</p>' +
        '<p>Puedes consultarla y descargarla directamente desde la app:</p>' +
        '<p><a href="' + APP_URL + '" style="display:inline-block;background:#22c55e;color:#fff;' +
        'padding:11px 22px;border-radius:7px;text-decoration:none;font-weight:bold;font-size:15px">' +
        'Abrir SM Academia 360</a></p>' +
        '<p style="color:#999;font-size:12px;margin-top:28px">SM Academia · ' +
        '<a href="' + APP_URL + '" style="color:#999">' + APP_URL + '</a></p>' +
        '</div>';
      MailApp.sendEmail({
        to:       a.email,
        subject:  asunto,
        htmlBody: html,
        name:     'SM Academia',
        replyTo:  EMAIL_EMPRESA.director
      });
      enviados++;
    } catch(e) {
      errores.push(a.email + ': ' + e.message);
    }
  }
  return { ok: true, enviados: enviados, errores: errores };
}

// ===========================================================================
//  RESERVAS PÚBLICAS — reservar.html
// ===========================================================================
var RES_HORA_INI_   = '17:00';
var RES_HORA_FIN_   = '18:30';
var RES_MAX_PLAZAS_ = 8;
var RES_APP_BASE_   = 'https://academiasmfutbol.github.io/sistema/';

function esFutbol_(linea) {
  return stripAccents_(String(linea || '')).toUpperCase().includes('FUTBOL');
}

function verificarClienteReserva_(data) {
  var book         = ss_();
  var alumnos      = sheetToJSON(book, 'ALUMNOS');
  var clientes     = sheetToJSON(book, 'CLIENTES');
  var inscripciones= sheetToJSON(book, 'INSCRIPCIONES');
  var reservas     = sheetToJSON(book, 'RESERVAS') || [];

  var nombreBusq = stripAccents_((data.nombre || '').trim());
  var telBusq    = String(data.telefono || '').replace(/\D/g, '').slice(-9);
  if (!nombreBusq || telBusq.length < 9)
    return { ok: false, error: 'Introduce nombre completo y teléfono de 9 dígitos.' };

  // Buscar alumno por nombre normalizado
  var alumno = null;
  for (var i = 0; i < alumnos.length; i++) {
    var a = alumnos[i];
    var n = stripAccents_((a.NOMBRE + ' ' + (a.APELLIDOS || '')).trim());
    if (n === nombreBusq) { alumno = a; break; }
  }
  if (!alumno) return { ok: false, error: 'Jugador no encontrado en el sistema.' };
  if (!stripAccents_(String(alumno.LINEA || '')).includes('FUTBOL'))
    return { ok: false, error: 'El jugador no pertenece a la línea SM Fútbol.' };

  // Buscar tutor y verificar teléfono
  var cliente = null;
  for (var j = 0; j < clientes.length; j++) {
    if (String(clientes[j].ID_CLIENTE) === String(alumno.ID_CLIENTE)) { cliente = clientes[j]; break; }
  }
  if (!cliente) return { ok: false, error: 'Perfil del tutor no encontrado.' };

  var telCliente = String(cliente['TELÉFONO'] || cliente.TELEFONO || '').replace(/\D/g, '').slice(-9);
  if (telCliente !== telBusq) return { ok: false, error: 'El teléfono no coincide con el registrado.' };

  // Inscripciones activas con días asignados
  var insActivas = inscripciones.filter(function(i) {
    return String(i.ID_ALUMNO) === String(alumno.ID_ALUMNO) &&
           String(i.ESTADO || '').toUpperCase() === 'ACTIVA' &&
           (i.DIAS_SEMANA || i.DIA_SEMANA);
  });
  if (!insActivas.length)
    return { ok: false, error: 'No hay inscripciones activas con días asignados.' };

  // Cuota mensual y uso actual
  var now    = new Date();
  var quota  = cuotaMensual_(insActivas, now.getFullYear(), now.getMonth());
  var mesStr = Utilities.formatDate(new Date(now.getFullYear(), now.getMonth(), 1), 'Europe/Madrid', 'yyyy-MM');
  var usadoMes = reservas.filter(function(r) {
    return String(r.ID_ALUMNO) === String(alumno.ID_ALUMNO) &&
           String(r.FECHA || '').startsWith(mesStr) &&
           String(r.ESTADO || '').toUpperCase() !== 'CANCELADA';
  }).length;

  // Slots disponibles y reservas activas del cliente
  var slots = slotsDisponibles_(inscripciones, reservas, alumno.ID_ALUMNO, now);
  var hoy   = Utilities.formatDate(now, 'Europe/Madrid', 'yyyy-MM-dd');
  var misRes = reservas.filter(function(r) {
    return String(r.ID_ALUMNO) === String(alumno.ID_ALUMNO) &&
           (r.FECHA || '') >= hoy &&
           String(r.ESTADO || '').toUpperCase() !== 'CANCELADA';
  }).sort(function(a, b) { return (a.FECHA || '') < (b.FECHA || '') ? -1 : 1; })
    .map(function(r) {
      return { id: r.ID_RESERVA, fecha: r.FECHA, fechaFmt: formatFechaEs_(r.FECHA || ''),
               hora: RES_HORA_INI_ + '–' + RES_HORA_FIN_, estado: r.ESTADO || 'CONFIRMADA',
               token: r.TOKEN_CANCEL || '' };
    });

  return { ok: true, idAlumno: String(alumno.ID_ALUMNO),
           nombre: (alumno.NOMBRE + ' ' + (alumno.APELLIDOS || '')).trim(),
           email: String(cliente.EMAIL || ''), telefono: telCliente,
           quota: quota, usadoMes: usadoMes, slots: slots, misReservas: misRes };
}

function crearReservaPublica_(data) {
  var book         = ss_();
  var alumnos      = sheetToJSON(book, 'ALUMNOS');
  var clientes     = sheetToJSON(book, 'CLIENTES');
  var inscripciones= sheetToJSON(book, 'INSCRIPCIONES');
  var reservas     = sheetToJSON(book, 'RESERVAS') || [];

  var nombreBusq = stripAccents_((data.nombre || '').trim());
  var telBusq    = String(data.telefono || '').replace(/\D/g, '').slice(-9);
  var fecha      = String(data.fecha || '');
  if (!nombreBusq || !telBusq || !/^\d{4}-\d{2}-\d{2}$/.test(fecha))
    return { ok: false, error: 'Datos incompletos.' };

  // Re-verificar cliente
  var alumno = null;
  for (var i = 0; i < alumnos.length; i++) {
    var a = alumnos[i];
    if (stripAccents_((a.NOMBRE + ' ' + (a.APELLIDOS || '')).trim()) === nombreBusq) { alumno = a; break; }
  }
  if (!alumno || !stripAccents_(String(alumno.LINEA || '')).includes('FUTBOL'))
    return { ok: false, error: 'Verificación fallida.' };

  var cliente = null;
  for (var j = 0; j < clientes.length; j++) {
    if (String(clientes[j].ID_CLIENTE) === String(alumno.ID_CLIENTE)) { cliente = clientes[j]; break; }
  }
  var telCliente = String(cliente ? (cliente['TELÉFONO'] || cliente.TELEFONO || '') : '').replace(/\D/g, '').slice(-9);
  if (telCliente !== telBusq) return { ok: false, error: 'Verificación fallida.' };

  // 24 horas de antelación
  var now = new Date();
  var fechaObj = new Date(fecha + 'T' + RES_HORA_INI_ + ':00');
  if ((fechaObj.getTime() - now.getTime()) < 24 * 3600000)
    return { ok: false, error: 'La reserva debe hacerse con al menos 24 horas de antelación.' };

  // Cuota mensual
  var insActivas = inscripciones.filter(function(i) {
    return String(i.ID_ALUMNO) === String(alumno.ID_ALUMNO) &&
           String(i.ESTADO || '').toUpperCase() === 'ACTIVA' &&
           (i.DIAS_SEMANA || i.DIA_SEMANA);
  });
  var quota   = cuotaMensual_(insActivas, now.getFullYear(), now.getMonth());
  var mesStr  = fecha.slice(0, 7);
  var usadoMes = reservas.filter(function(r) {
    return String(r.ID_ALUMNO) === String(alumno.ID_ALUMNO) &&
           String(r.FECHA || '').startsWith(mesStr) &&
           String(r.ESTADO || '').toUpperCase() !== 'CANCELADA';
  }).length;
  if (usadoMes >= quota)
    return { ok: false, error: 'Límite mensual alcanzado (' + quota + ' reservas). Podrás reservar el próximo mes.' };

  // ¿Ya tiene reserva este día?
  if (reservas.some(function(r) {
    return r.FECHA === fecha && String(r.ID_ALUMNO) === String(alumno.ID_ALUMNO) &&
           String(r.ESTADO || '').toUpperCase() !== 'CANCELADA';
  })) return { ok: false, error: 'Ya tienes una reserva para esta fecha.' };

  // ¿Es abonado SM Fútbol en este día de la semana? No necesita reservar su propia plaza
  var dowCheck = new Date(fecha + 'T12:00:00').getDay();
  var NAMES_AB = ['DOMINGO','LUNES','MARTES','MIERCOLES','JUEVES','VIERNES','SABADO'];
  var esAbonado = inscripciones.some(function(ins) {
    if (String(ins.ID_ALUMNO) !== String(alumno.ID_ALUMNO)) return false;
    if (String(ins.ESTADO || '').toUpperCase() !== 'ACTIVA') return false;
    if (!esFutbol_(String(ins.LINEA || ''))) return false;
    var parts = String(ins.DIAS_SEMANA || ins.DIA_SEMANA || '').split(/[,;\s]+/).filter(Boolean);
    return parts.some(function(p) {
      var idx = NAMES_AB.findIndex(function(n) { return n.startsWith(stripAccents_(p.trim()).slice(0,3)); });
      return idx === dowCheck;
    });
  });
  if (esAbonado) return { ok: false, error: 'Ya tienes plaza en esta sesión por tu mensualidad. No es necesario reservar.' };

  // Capacidad del día: abonados SM Fútbol únicos + reservas públicas
  var dow = new Date(fecha + 'T12:00:00').getDay();
  var NAMES = ['DOMINGO','LUNES','MARTES','MIERCOLES','JUEVES','VIERNES','SABADO'];
  var seenCap = {};
  inscripciones.forEach(function(i) {
    if (String(i.ESTADO || '').toUpperCase() !== 'ACTIVA') return;
    if (!esFutbol_(String(i.LINEA || ''))) return;
    var parts = String(i.DIAS_SEMANA || i.DIA_SEMANA || '').split(/[,;\s]+/).filter(Boolean);
    var tieneDia = parts.some(function(p) {
      var norm = stripAccents_(p.trim()).slice(0, 3);
      var idx = NAMES.findIndex(function(n) { return n.startsWith(norm); });
      return idx === dow;
    });
    if (tieneDia) {
      var key = String(i.ID_ALUMNO || i.NOMBRE_ALUMNO || '');
      if (key) seenCap[key] = true;
    }
  });
  var abonadosDia = Object.keys(seenCap).length;
  var reservasDia = reservas.filter(function(r) {
    return r.FECHA === fecha && String(r.ESTADO || '').toUpperCase() !== 'CANCELADA';
  }).length;
  if (abonadosDia + reservasDia >= RES_MAX_PLAZAS_)
    return { ok: false, error: 'No quedan plazas libres para esta fecha.' };

  // Crear reserva
  var sheet = book.getSheetByName('RESERVAS');
  if (!sheet) return { ok: false, error: 'Hoja RESERVAS no encontrada. Contacta con la academia.' };

  var existentes = sheetToJSON(book, 'RESERVAS') || [];
  var nextNum = existentes.length + 1;
  var idReserva = 'RESERVA-' + String(nextNum).padStart(3, '0');
  var token     = Utilities.getUuid();
  var ahora     = Utilities.formatDate(now, 'Europe/Madrid', 'yyyy-MM-dd HH:mm:ss');
  var nombreAlu = (alumno.NOMBRE + ' ' + (alumno.APELLIDOS || '')).trim();

  appendRow('RESERVAS', {
    ID_RESERVA: idReserva, ID_ALUMNO: String(alumno.ID_ALUMNO),
    NOMBRE_ALUMNO: nombreAlu, EMAIL_CLIENTE: String(cliente ? (cliente.EMAIL || '') : ''),
    TELEFONO_CLIENTE: telCliente, FECHA: fecha,
    HORA_INI: RES_HORA_INI_, HORA_FIN: RES_HORA_FIN_,
    ESTADO: 'CONFIRMADA', FECHA_CREACION: ahora, TOKEN_CANCEL: token, FUENTE: 'PUBLICA'
  });

  // Email de confirmación
  var emailDest  = String(cliente ? (cliente.EMAIL || '') : '');
  var fechaFmt   = formatFechaEs_(fecha);
  var cancelUrl  = RES_APP_BASE_ + 'reservar.html?cancelar=' + token;
  if (emailDest) {
    try {
      MailApp.sendEmail({
        to: emailDest,
        subject: '✅ Reserva confirmada – ' + fechaFmt + ' – SM Academia',
        htmlBody: '<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">' +
          '<div style="background:#1a6b3a;padding:24px;text-align:center">' +
          '<h1 style="color:#fff;font-size:20px;margin:0">SM Academia</h1></div>' +
          '<div style="padding:24px">' +
          '<h2 style="color:#1a6b3a;font-size:18px;margin-top:0">✅ Reserva confirmada</h2>' +
          '<p style="margin:4px 0"><strong>Jugador:</strong> ' + nombreAlu + '</p>' +
          '<p style="margin:4px 0"><strong>Fecha:</strong> ' + fechaFmt + '</p>' +
          '<p style="margin:4px 0"><strong>Horario:</strong> ' + RES_HORA_INI_ + ' – ' + RES_HORA_FIN_ + '</p>' +
          '<p style="margin:4px 0 20px"><strong>Referencia:</strong> ' + idReserva + '</p>' +
          '<p style="font-size:13px;color:#555">¿Necesitas cancelar? Hazlo con al menos 24 h de antelación:</p>' +
          '<a href="' + cancelUrl + '" style="display:inline-block;background:#ef4444;color:#fff;' +
          'padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600;margin-bottom:24px">Cancelar reserva</a>' +
          '<p style="font-size:11px;color:#999;margin-top:24px">SM Academia · <a href="' + RES_APP_BASE_ + '" style="color:#999">' + RES_APP_BASE_ + '</a></p>' +
          '</div></div>',
        name: 'SM Academia', replyTo: EMAIL_EMPRESA.director
      });
    } catch(e) { Logger.log('ERROR email reserva ' + idReserva + ' → ' + emailDest + ': ' + e); /* reserva igualmente creada */ }
  }

  return { ok: true, idReserva: idReserva, fecha: fecha, fechaFmt: fechaFmt,
           hora: RES_HORA_INI_ + ' – ' + RES_HORA_FIN_,
           email: emailDest, token: token };
}

function cancelarReservaPublica_(data) {
  var token = String(data.token || '').trim();
  if (!token) return { ok: false, error: 'Token inválido.' };

  var book    = ss_();
  var reservas = sheetToJSON(book, 'RESERVAS') || [];
  var reserva  = null;
  for (var i = 0; i < reservas.length; i++) {
    if (String(reservas[i].TOKEN_CANCEL || '') === token) { reserva = reservas[i]; break; }
  }
  if (!reserva) return { ok: false, error: 'Reserva no encontrada.' };
  if (String(reserva.ESTADO || '').toUpperCase() === 'CANCELADA')
    return { ok: false, error: 'Esta reserva ya estaba cancelada.' };

  var fechaObj = new Date((reserva.FECHA || '') + 'T' + RES_HORA_INI_ + ':00');
  if ((fechaObj.getTime() - new Date().getTime()) < 24 * 3600000)
    return { ok: false, error: 'No es posible cancelar con menos de 24 horas de antelación.' };

  updateRow('RESERVAS', reserva.ID_RESERVA, { ESTADO: 'CANCELADA' });
  return { ok: true, idReserva: reserva.ID_RESERVA,
           fecha: reserva.FECHA, fechaFmt: formatFechaEs_(reserva.FECHA || ''),
           nombre: reserva.NOMBRE_ALUMNO || '' };
}

function getReservaPorToken_(data) {
  var token = String(data.token || '').trim();
  if (!token) return { ok: false, error: 'Token inválido.' };
  var reservas = sheetToJSON(ss_(), 'RESERVAS') || [];
  for (var i = 0; i < reservas.length; i++) {
    var r = reservas[i];
    if (String(r.TOKEN_CANCEL || '') === token) {
      return { ok: true, idReserva: r.ID_RESERVA, nombre: r.NOMBRE_ALUMNO || '',
               fecha: r.FECHA || '', fechaFmt: formatFechaEs_(r.FECHA || ''),
               hora: RES_HORA_INI_ + ' – ' + RES_HORA_FIN_, estado: r.ESTADO || 'CONFIRMADA' };
    }
  }
  return { ok: false, error: 'Reserva no encontrada.' };
}

// ── Aviso por email al crear reserva desde el panel admin ──────────────────

function enviarAvisoReservaAdmin_(data) {
  var email     = String(data.email    || '').trim();
  var nombre    = String(data.nombre   || '').trim();
  var fecha     = String(data.fecha    || '').trim();
  var hIni      = String(data.horaIni  || RES_HORA_INI_).trim();
  var hFin      = String(data.horaFin  || RES_HORA_FIN_).trim();
  var notas     = String(data.notas    || '').trim();
  var idReserva = String(data.idReserva|| '').trim();

  if (!email) return { ok: false, error: 'Sin dirección de email.' };

  var fechaFmt = formatFechaEs_(fecha) || fecha;

  try {
    MailApp.sendEmail({
      to:      email,
      subject: '📅 Reserva confirmada – ' + fechaFmt + ' – SM Academia',
      htmlBody:
        '<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">' +
        '<div style="background:#1a6b3a;padding:24px;text-align:center">' +
        '<h1 style="color:#fff;font-size:20px;margin:0">SM Academia</h1></div>' +
        '<div style="padding:24px">' +
        '<h2 style="color:#1a6b3a;font-size:18px;margin-top:0">📅 Tienes una reserva</h2>' +
        '<p style="margin:4px 0"><strong>Nombre:</strong> ' + nombre + '</p>' +
        '<p style="margin:4px 0"><strong>Fecha:</strong> ' + fechaFmt + '</p>' +
        '<p style="margin:4px 0"><strong>Horario:</strong> ' + hIni + ' – ' + hFin + '</p>' +
        (idReserva ? '<p style="margin:4px 0"><strong>Referencia:</strong> ' + idReserva + '</p>' : '') +
        (notas ? '<p style="margin:12px 0 4px"><strong>Notas:</strong></p><p style="margin:0;color:#374151">' + notas + '</p>' : '') +
        '<p style="font-size:13px;color:#555;margin-top:20px">Para cualquier consulta o cancelación, contacta con la academia.</p>' +
        '<p style="font-size:11px;color:#999;margin-top:24px">SM Academia · <a href="' + RES_APP_BASE_ + '" style="color:#999">' + RES_APP_BASE_ + '</a></p>' +
        '</div></div>',
      name:    'SM Academia',
      replyTo: EMAIL_EMPRESA.director
    });
    return { ok: true };
  } catch(e) {
    return { ok: false, error: e.toString() };
  }
}

// ── Stripe helpers ──────────────────────────────────────────────────────────

function _stripePost_(path, paramsFlat) {
  var key = PropertiesService.getScriptProperties().getProperty('STRIPE_SECRET');
  if (!key) throw new Error('STRIPE_SECRET no configurada en Propiedades del script');
  var payload = Object.keys(paramsFlat).map(function(k) {
    return encodeURIComponent(k) + '=' + encodeURIComponent(paramsFlat[k]);
  }).join('&');
  var resp = UrlFetchApp.fetch('https://api.stripe.com/v1' + path, {
    method: 'post',
    headers: { Authorization: 'Basic ' + Utilities.base64Encode(key + ':') },
    contentType: 'application/x-www-form-urlencoded',
    payload: payload,
    muteHttpExceptions: true
  });
  return JSON.parse(resp.getContentText());
}

function _stripeGet_(path) {
  var key = PropertiesService.getScriptProperties().getProperty('STRIPE_SECRET');
  if (!key) throw new Error('STRIPE_SECRET no configurada');
  var resp = UrlFetchApp.fetch('https://api.stripe.com/v1' + path, {
    headers: { Authorization: 'Basic ' + Utilities.base64Encode(key + ':') },
    muteHttpExceptions: true
  });
  return JSON.parse(resp.getContentText());
}

// ── Slots para jugadores externos (sin restricción de inscripción) ──────────

function getSlotsExternos_(data) {
  var book         = ss_();
  var inscripciones= sheetToJSON(book, 'INSCRIPCIONES');
  var reservas     = sheetToJSON(book, 'RESERVAS') || [];
  var now          = new Date();
  var slots = slotsDisponibles_(inscripciones, reservas, '__EXTERNO__', now);
  return { ok: true, slots: slots };
}

// ── Crear reserva pendiente de pago (jugadores externos) ───────────────────

function crearReservaPendiente_(data) {
  var nombre    = String(data.nombre   || '').trim();
  var email     = String(data.email    || '').trim();
  var telefono  = String(data.telefono || '').replace(/\D/g, '').slice(-9);
  var fecha     = String(data.fecha    || '');
  var esAlcotan = data.esAlcotan === true || data.esAlcotan === 'true';

  if (!nombre || !email || telefono.length < 9 || !/^\d{4}-\d{2}-\d{2}$/.test(fecha))
    return { ok: false, error: 'Datos incompletos.' };
  if (!/^[^@]+@[^@]+\.[^@]+$/.test(email))
    return { ok: false, error: 'Email inválido.' };

  var now = new Date();
  var fechaObj = new Date(fecha + 'T' + RES_HORA_INI_ + ':00');
  if ((fechaObj.getTime() - now.getTime()) < 24 * 3600000)
    return { ok: false, error: 'La reserva debe hacerse con al menos 24 horas de antelación.' };

  var book         = ss_();
  var inscripciones= sheetToJSON(book, 'INSCRIPCIONES');
  var reservas     = sheetToJSON(book, 'RESERVAS') || [];

  var dow = new Date(fecha + 'T12:00:00').getDay();
  var NAMES = ['DOMINGO','LUNES','MARTES','MIERCOLES','JUEVES','VIERNES','SABADO'];
  var seenCap = {};
  inscripciones.forEach(function(i) {
    if (String(i.ESTADO || '').toUpperCase() !== 'ACTIVA') return;
    if (!esFutbol_(String(i.LINEA || ''))) return;
    var parts = String(i.DIAS_SEMANA || i.DIA_SEMANA || '').split(/[,;\s]+/).filter(Boolean);
    var tieneDia = parts.some(function(p) {
      var idx = NAMES.findIndex(function(n) { return n.startsWith(stripAccents_(p.trim()).slice(0, 3)); });
      return idx === dow;
    });
    if (tieneDia) { var key = String(i.ID_ALUMNO || ''); if (key) seenCap[key] = true; }
  });
  var abonadosDia = Object.keys(seenCap).length;
  var reservasDia = reservas.filter(function(r) {
    var est = String(r.ESTADO || '').toUpperCase();
    return r.FECHA === fecha && (est === 'CONFIRMADA' || est === 'PENDIENTE_PAGO');
  }).length;
  if (abonadosDia + reservasDia >= RES_MAX_PLAZAS_)
    return { ok: false, error: 'No quedan plazas libres para esta fecha.' };

  var sheet = book.getSheetByName('RESERVAS');
  if (!sheet) return { ok: false, error: 'Hoja RESERVAS no encontrada.' };
  var existentes = sheetToJSON(book, 'RESERVAS') || [];

  // Prevenir doble pago: si ya existe PENDIENTE_PAGO para misma persona+fecha, reutilizar sesión Stripe
  var nombreUpper = nombre.toUpperCase();
  var dupPend = null;
  for (var di = 0; di < existentes.length; di++) {
    var er = existentes[di];
    if (er.FECHA === fecha &&
        String(er.NOMBRE_ALUMNO || '').toUpperCase() === nombreUpper &&
        String(er.ESTADO || '').toUpperCase() === 'PENDIENTE_PAGO' &&
        er.STRIPE_SESSION) { dupPend = er; break; }
  }
  if (dupPend) {
    try {
      var existSes = _stripeGet_('/checkout/sessions/' + dupPend.STRIPE_SESSION);
      if (existSes.payment_status === 'paid')
        return confirmarPagoReserva_({ sessionId: dupPend.STRIPE_SESSION, idReserva: dupPend.ID_RESERVA });
      if (existSes.status === 'open' && existSes.url)
        return { ok: true, idReserva: dupPend.ID_RESERVA, sessionId: dupPend.STRIPE_SESSION,
                 checkoutUrl: existSes.url, fecha: dupPend.FECHA,
                 fechaFmt: formatFechaEs_(dupPend.FECHA) };
    } catch(dupE) {}
    updateRow('RESERVAS', dupPend.ID_RESERVA, { ESTADO: 'CANCELADA' });
  }

  var nextNum    = existentes.length + 1;
  var idReserva  = 'RESERVA-' + String(nextNum).padStart(3, '0');
  var token      = Utilities.getUuid();
  var ahora      = Utilities.formatDate(now, 'Europe/Madrid', 'yyyy-MM-dd HH:mm:ss');
  var precioCents= esAlcotan ? 1700 : 2000;
  var precioLabel= esAlcotan ? '17,00 €' : '20,00 €';
  var clubLabel  = esAlcotan ? 'C.D. Alcotán Canarias' : 'Externo';
  var fechaFmt   = formatFechaEs_(fecha);

  appendRow('RESERVAS', {
    ID_RESERVA: idReserva, ID_ALUMNO: '', NOMBRE_ALUMNO: nombre,
    EMAIL_CLIENTE: email, TELEFONO_CLIENTE: telefono, FECHA: fecha,
    HORA_INI: RES_HORA_INI_, HORA_FIN: RES_HORA_FIN_,
    ESTADO: 'PENDIENTE_PAGO', FECHA_CREACION: ahora,
    TOKEN_CANCEL: token, FUENTE: 'PUBLICA_PAGO', STRIPE_SESSION: ''
  });

  var successUrl = RES_APP_BASE_ + 'reservar.html?pago=ok&session_id={CHECKOUT_SESSION_ID}&id=' + encodeURIComponent(idReserva);
  var cancelUrl  = RES_APP_BASE_ + 'reservar.html?pago=cancel';

  var sessionData;
  try {
    sessionData = _stripePost_('/checkout/sessions', {
      'mode': 'payment',
      'customer_email': email,
      'payment_method_types[0]': 'card',
      'line_items[0][price_data][currency]': 'eur',
      'line_items[0][price_data][unit_amount]': String(precioCents),
      'line_items[0][price_data][product_data][name]': 'Sesión grupal SM Fútbol · ' + fechaFmt,
      'line_items[0][price_data][product_data][description]': '17:00–18:30 · ' + clubLabel,
      'line_items[0][quantity]': '1',
      'success_url': successUrl,
      'cancel_url': cancelUrl,
      'metadata[idReserva]': idReserva
    });
  } catch(e) {
    updateRow('RESERVAS', idReserva, { ESTADO: 'CANCELADA' });
    return { ok: false, error: 'Error al crear sesión de pago: ' + e.toString() };
  }

  if (sessionData.error) {
    updateRow('RESERVAS', idReserva, { ESTADO: 'CANCELADA' });
    return { ok: false, error: 'Error Stripe: ' + (sessionData.error.message || 'inténtalo de nuevo') };
  }

  updateRow('RESERVAS', idReserva, { STRIPE_SESSION: sessionData.id });

  return { ok: true, idReserva: idReserva, sessionId: sessionData.id,
           checkoutUrl: sessionData.url, precioLabel: precioLabel,
           fecha: fecha, fechaFmt: fechaFmt };
}

// ── Confirmar reserva tras pago Stripe ─────────────────────────────────────

function confirmarPagoReserva_(data) {
  var sessionId = String(data.sessionId || '').trim();
  var idReserva = String(data.idReserva || '').trim();
  if (!sessionId || !idReserva) return { ok: false, error: 'Datos incompletos.' };

  var book     = ss_();
  var reservas = sheetToJSON(book, 'RESERVAS') || [];
  var reserva  = null;
  for (var i = 0; i < reservas.length; i++) {
    if (String(reservas[i].ID_RESERVA || '') === idReserva) { reserva = reservas[i]; break; }
  }
  if (!reserva) return { ok: false, error: 'Reserva no encontrada.' };

  var estado = String(reserva.ESTADO || '').toUpperCase();
  if (estado === 'CONFIRMADA')
    return { ok: true, idReserva: idReserva, fecha: reserva.FECHA || '',
             fechaFmt: formatFechaEs_(reserva.FECHA || ''), nombre: reserva.NOMBRE_ALUMNO || '',
             email: reserva.EMAIL_CLIENTE || '', hora: RES_HORA_INI_ + ' – ' + RES_HORA_FIN_,
             token: reserva.TOKEN_CANCEL || '' };

  var session;
  try {
    session = _stripeGet_('/checkout/sessions/' + sessionId);
  } catch(e) {
    return { ok: false, error: 'Error al verificar el pago.' };
  }
  if (session.error) return { ok: false, error: 'Error al verificar el pago.' };
  if (session.payment_status !== 'paid') return { ok: false, error: 'El pago no se ha completado.' };

  updateRow('RESERVAS', idReserva, { ESTADO: 'CONFIRMADA', STRIPE_SESSION: sessionId });

  var nombre   = reserva.NOMBRE_ALUMNO || '';
  var email    = reserva.EMAIL_CLIENTE || '';
  var fecha    = reserva.FECHA || '';
  var fechaFmt = formatFechaEs_(fecha);
  var cancelUrl= RES_APP_BASE_ + 'reservar.html?cancelar=' + (reserva.TOKEN_CANCEL || '');

  if (email) {
    try {
      MailApp.sendEmail({
        to: email,
        subject: '✅ Reserva confirmada · Pago recibido – ' + fechaFmt + ' – SM Academia',
        htmlBody: '<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">' +
          '<div style="background:#1a6b3a;padding:24px;text-align:center">' +
          '<h1 style="color:#fff;font-size:20px;margin:0">SM Academia</h1></div>' +
          '<div style="padding:24px">' +
          '<h2 style="color:#1a6b3a;font-size:18px;margin-top:0">✅ Reserva confirmada · Pago recibido</h2>' +
          '<p style="margin:4px 0"><strong>Jugador:</strong> ' + nombre + '</p>' +
          '<p style="margin:4px 0"><strong>Fecha:</strong> ' + fechaFmt + '</p>' +
          '<p style="margin:4px 0"><strong>Horario:</strong> ' + RES_HORA_INI_ + ' – ' + RES_HORA_FIN_ + '</p>' +
          '<p style="margin:4px 0 20px"><strong>Referencia:</strong> ' + idReserva + '</p>' +
          '<p style="font-size:13px;color:#555">¿Necesitas cancelar? Hazlo con al menos 24 h de antelación:</p>' +
          '<a href="' + cancelUrl + '" style="display:inline-block;background:#ef4444;color:#fff;' +
          'padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600;margin-bottom:24px">Cancelar reserva</a>' +
          '</div></div>',
        name: 'SM Academia', replyTo: EMAIL_EMPRESA.director
      });
    } catch(e) { Logger.log('ERROR email pago reserva ' + idReserva + ' → ' + email + ': ' + e); }
  }

  return { ok: true, idReserva: idReserva, fecha: fecha, fechaFmt: fechaFmt,
           nombre: nombre, email: email, hora: RES_HORA_INI_ + ' – ' + RES_HORA_FIN_,
           token: reserva.TOKEN_CANCEL || '' };
}

// ── Stripe webhook (checkout.session.completed) ────────────────────────────

function stripeWebhook_(evt) {
  if (!evt || evt.type !== 'checkout.session.completed') return { ok: true, skipped: true };
  var obj = evt.data && evt.data.object;
  if (!obj) return { ok: false, error: 'missing event object' };
  var sessionId = obj.id;
  var idReserva = obj.metadata && obj.metadata.idReserva;
  if (!sessionId || !idReserva) return { ok: false, error: 'missing sessionId or idReserva in metadata' };
  return confirmarPagoReserva_({ sessionId: sessionId, idReserva: idReserva });
}

// ── Helpers internos ────────────────────────────────────────────────────────

function cuotaMensual_(insActivas, year, month) {
  var NAMES = ['DOMINGO','LUNES','MARTES','MIERCOLES','JUEVES','VIERNES','SABADO'];
  var uniqueDays = [];
  insActivas.forEach(function(ins) {
    String(ins.DIAS_SEMANA || ins.DIA_SEMANA || '').split(/[,;\s]+/).filter(Boolean)
      .forEach(function(p) {
        var idx = NAMES.findIndex(function(n) { return n.startsWith(stripAccents_(p.trim()).slice(0, 3)); });
        if (idx >= 0 && uniqueDays.indexOf(idx) === -1) uniqueDays.push(idx);
      });
  });
  if (!uniqueDays.length) return 4;
  var total = 0, daysInMonth = new Date(year, month + 1, 0).getDate();
  for (var d = 1; d <= daysInMonth; d++) {
    if (uniqueDays.indexOf(new Date(year, month, d).getDay()) >= 0) total++;
  }
  return total;
}

function slotsDisponibles_(inscripciones, reservas, idAlumno, now) {
  var NAMES = ['DOMINGO','LUNES','MARTES','MIERCOLES','JUEVES','VIERNES','SABADO'];

  // Solo inscripciones SM Fútbol activas (todas, sin dedup global)
  var smFutbolActivas = inscripciones.filter(function(i) {
    if (String(i.ESTADO || '').toUpperCase() !== 'ACTIVA') return false;
    if (!esFutbol_(String(i.LINEA || ''))) return false;
    return !!(i.DIAS_SEMANA || i.DIA_SEMANA);
  });

  // Días de sesión = unión de todos los días de las inscripciones SM Fútbol
  var sessionDays = [];
  smFutbolActivas.forEach(function(ins) {
    String(ins.DIAS_SEMANA || ins.DIA_SEMANA || '').split(/[,;\s]+/).filter(Boolean)
      .forEach(function(p) {
        var idx = NAMES.findIndex(function(n) { return n.startsWith(stripAccents_(p.trim()).slice(0, 3)); });
        if (idx >= 0 && sessionDays.indexOf(idx) === -1) sessionDays.push(idx);
      });
  });

  var slots = [];
  for (var i = 1; i <= 45 && slots.length < 12; i++) {
    var date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    var dow  = date.getDay();
    if (sessionDays.indexOf(dow) === -1) continue;
    if ((date.getTime() - now.getTime()) < 24 * 3600000) continue;

    var fechaStr = Utilities.formatDate(date, 'Europe/Madrid', 'yyyy-MM-dd');

    // Abonados: alumnos SM Fútbol únicos (por ID_ALUMNO) con este día en su inscripción
    var seenAlu = {};
    smFutbolActivas.forEach(function(ins) {
      var parts = String(ins.DIAS_SEMANA || ins.DIA_SEMANA || '').split(/[,;\s]+/).filter(Boolean);
      var tieneDia = parts.some(function(p) {
        var idx = NAMES.findIndex(function(n) { return n.startsWith(stripAccents_(p.trim()).slice(0, 3)); });
        return idx === dow;
      });
      if (tieneDia) {
        var key = String(ins.ID_ALUMNO || ins.NOMBRE_ALUMNO || '');
        if (key) seenAlu[key] = true;
      }
    });
    var abonadosDia = Object.keys(seenAlu).length;

    var reservasDia = reservas.filter(function(r) {
      return r.FECHA === fechaStr && String(r.ESTADO || '').toUpperCase() !== 'CANCELADA';
    }).length;

    var total = abonadosDia + reservasDia;
    var libres = Math.max(0, RES_MAX_PLAZAS_ - total);
    var listaEspera = total >= RES_MAX_PLAZAS_;

    var yaReservado = reservas.some(function(r) {
      return r.FECHA === fechaStr && String(r.ID_ALUMNO) === String(idAlumno) &&
             String(r.ESTADO || '').toUpperCase() !== 'CANCELADA';
    });

    // El alumno ya tiene plaza por mensualidad en este día de semana
    var esAbonado = inscripciones.some(function(ins) {
      if (String(ins.ID_ALUMNO) !== String(idAlumno)) return false;
      if (String(ins.ESTADO || '').toUpperCase() !== 'ACTIVA') return false;
      if (!esFutbol_(String(ins.LINEA || ''))) return false;
      var parts = String(ins.DIAS_SEMANA || ins.DIA_SEMANA || '').split(/[,;\s]+/).filter(Boolean);
      return parts.some(function(p) {
        var idx = NAMES.findIndex(function(n) { return n.startsWith(stripAccents_(p.trim()).slice(0, 3)); });
        return idx === dow;
      });
    });

    slots.push({ fecha: fechaStr, fechaFmt: formatFechaEs_(fechaStr), dow: dow,
                 libres: libres, listaEspera: listaEspera, yaReservado: yaReservado,
                 esAbonado: esAbonado, abonadosDia: abonadosDia });
  }
  return slots;
}

function formatFechaEs_(fecha) {
  if (!fecha) return '';
  var DIAS  = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
  var MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto',
               'septiembre','octubre','noviembre','diciembre'];
  var d = new Date(fecha + 'T12:00:00');
  return DIAS[d.getDay()] + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()];
}

// ===========================================================================
//  CAMPUS NAVIDAD 2026 — EMAILS DE CONFIRMACIÓN DE PLAZA
// ===========================================================================
function enviarConfirmacionCampusNavidad_(body) {
  var book = ss_();
  var actividades   = sheetToJSON(book, 'ACTIVIDADES');
  var inscripciones = sheetToJSON(book, 'INSCRIPCIONES');
  var alumnos       = sheetToJSON(book, 'ALUMNOS');
  var clientes      = sheetToJSON(book, 'CLIENTES');

  // IDs de actividades de tipo CAMPUS (dinámico)
  var campusActIds = {};
  actividades.forEach(function(a) {
    if (String(a.TIPO || '').toUpperCase() === 'CAMPUS') campusActIds[String(a.ID)] = a;
  });

  var alumnoMap = {};
  alumnos.forEach(function(a) { alumnoMap[String(a.ID_ALUMNO)] = a; });

  var clienteMap = {};
  clientes.forEach(function(c) { clienteMap[String(c.ID_CLIENTE)] = c; });

  // Configuración de pago desde Script Properties
  var props = PropertiesService.getScriptProperties();
  var bizum = props.getProperty('BIZUM_CAMPUS') || '';
  var iban  = props.getProperty('IBAN_EMPRESA') || '';

  // Filtrar inscripciones de campus activas
  var target = body && body.inscripcionId ? String(body.inscripcionId) : null;
  var campusInsc = inscripciones.filter(function(i) {
    if (String(i.ESTADO || '').toUpperCase() === 'BAJA') return false;
    if (!campusActIds[String(i.ID_ACTIVIDAD)]) return false;
    if (target) return String(i.ID_INSCRIPCION) === target;
    return true;
  });

  if (!campusInsc.length) {
    return { ok: false, error: 'No hay inscripciones activas al campus navidad' };
  }

  var enviados = 0, errores = [];

  campusInsc.forEach(function(insc) {
    try {
      var alumno  = alumnoMap[String(insc.ID_ALUMNO)] || {};
      var cliente = clienteMap[String(alumno.ID_CLIENTE || '')] || {};
      var email   = cliente.EMAIL || '';
      if (!email) { errores.push('Sin email: ' + insc.ID_INSCRIPCION); return; }

      var activ      = campusActIds[String(insc.ID_ACTIVIDAD)] || {};
      var precio     = insc.PRECIO_ACORDADO || activ.PRECIO || '';
      var nombreFam  = ((cliente.NOMBRE||'') + ' ' + (cliente.APELLIDOS||'')).trim();
      var nombreNiño = ((alumno.NOMBRE||'')  + ' ' + (alumno.APELLIDOS||'')).trim();
      MailApp.sendEmail({
        to:       email,
        replyTo:  EMAIL_EMPRESA.director,
        name:     'SM Academia · Campus de Navidad',
        subject:  '✅ Plaza confirmada · Campus de Navidad 2026 — SM Academia',
        htmlBody: _htmlCampus_(nombreFam, nombreNiño, activ, precio, bizum, iban, insc.ID_INSCRIPCION),
      });
      enviados++;
    } catch(err) {
      errores.push(String(insc.ID_INSCRIPCION) + ': ' + err.message);
    }
  });

  return { ok: true, enviados: enviados, total: campusInsc.length, errores: errores };
}

function _htmlCampus_(familia, alumno, activ, precio, bizum, iban, refInsc) {
  var nombreAct  = String(activ.NOMBRE  || 'Campus Navidad 2026');
  var linea      = String(activ.LINEA   || '').toUpperCase().trim();
  var centro     = String(activ.CENTRO  || '').toUpperCase().trim();
  var esSemana   = /semana/i.test(nombreAct);
  var esDiaSuelto = /d[íi]a suelto/i.test(nombreAct);

  var ubicacion, actividadesHtml, cierreTexto;
  if (linea === 'SM FÚTBOL') {
    ubicacion       = 'Campo de Fútbol Cuevas Torres · Las Palmas de G.C.';
    actividadesHtml = '<h3 style="margin:0 0 10px;color:#1b5e20;font-size:14px">⚽ ¿Qué vamos a hacer?</h3>'
      + '<p style="margin:0;font-size:14px;line-height:1.6;color:#2e7d32"><strong>Tecnificación · Partidos · Panna</strong><br>'
      + 'Días de fútbol en Cuevas Torres: entrenamientos, duelos 1vs1 de Panna, partidos entre compañeros y mucha diversión en un ambiente seguro y familiar. ¡Garantizamos que lo van a disfrutar al máximo!</p>';
    cierreTexto     = '¡Hasta el campus y felices fiestas! 🎅';
  } else if (centro === 'CEIP ESCALERITAS') {
    ubicacion       = 'CEIP Escaleritas · Las Palmas de G.C.';
    actividadesHtml = '<h3 style="margin:0 0 10px;color:#1b5e20;font-size:14px">🏃 ¿Qué vamos a hacer?</h3>'
      + '<p style="margin:0;font-size:14px;line-height:1.6;color:#2e7d32"><strong>Multideporte · Baile · Manualidades</strong><br>'
      + 'Cada jornada combina actividad física, taller creativo y juego en grupo: deportes, coreografías, manualidades navideñas y mucho más. ¡Un campus para disfrutar juntos!</p>';
    cierreTexto     = '¡Hasta el campus y felices fiestas! 🎄';
  } else if (centro === 'CEIP ATLÁNTIDA') {
    ubicacion       = 'CEIP Atlántida · Las Palmas de G.C.';
    actividadesHtml = '<h3 style="margin:0 0 10px;color:#1b5e20;font-size:14px">🎄 ¿Qué vamos a hacer?</h3>'
      + '<p style="margin:0;font-size:14px;line-height:1.6;color:#2e7d32"><strong>Actividades navideñas</strong><br>'
      + 'Días de diversión, deporte y actividades en un ambiente festivo. ¡Garantizamos una experiencia única para los más pequeños!</p>';
    cierreTexto     = '¡Hasta el campus y felices fiestas! 🎅';
  } else {
    ubicacion       = centro || 'Campus Navidad 2026';
    actividadesHtml = '<h3 style="margin:0 0 10px;color:#1b5e20;font-size:14px">🎄 ¿Qué vamos a hacer?</h3>'
      + '<p style="margin:0;font-size:14px;line-height:1.6;color:#2e7d32"><strong>Actividades navideñas</strong><br>'
      + 'Días de diversión y aprendizaje que vuestros hijos e hijas recordarán para siempre.</p>';
    cierreTexto     = '¡Hasta el campus y felices fiestas! 🎅';
  }

  var fechaRow = esDiaSuelto
    ? '<tr><td style="padding:5px 10px 5px 0;color:#666">📅 Fecha</td><td style="padding:5px 0;font-weight:600">A confirmar</td></tr>'
    : esSemana
    ? '<tr><td style="padding:5px 10px 5px 0;color:#666">📅 Fechas</td><td style="padding:5px 0;font-weight:600">Semana 1 ó Semana 2 · Del 23 dic al 5 ene</td></tr>'
    : '<tr><td style="padding:5px 10px 5px 0;color:#666">📅 Fechas</td><td style="padding:5px 0;font-weight:600">Del 23 de diciembre al 5 de enero · 8 jornadas</td></tr>';

  var ibanRow = iban
    ? '<p style="margin:14px 0 6px;font-size:14px"><strong>2. Transferencia bancaria</strong><br>'
    + '<code style="background:#f5f5f5;padding:3px 8px;border-radius:4px;font-size:13px">' + iban + '</code><br>'
    + '<span style="font-size:12px;color:#666">Concepto: Campus Navidad 2026 · ' + alumno + '</span></p>'
    : '';
  var enlacePago = String(activ.ENLACE_PAGO || '').trim();
  var stripeBtn  = enlacePago
    ? '<p style="margin:12px 0"><a href="' + enlacePago + '" style="display:inline-block;background:#635bff;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-size:14px;font-weight:600">💳 Pagar ahora</a></p>'
    : '';
  var precioRow = precio
    ? '<tr><td style="padding:5px 10px 5px 0;color:#666">💶 Precio</td><td style="padding:5px 0;font-weight:600;color:#2e7d32">' + precio + ' €</td></tr>'
    : '';
  var bizumRow = bizum
    ? '<p style="margin:6px 0;font-size:14px"><strong>1. Bizum</strong><br><span style="font-size:18px;font-weight:700;color:#1565c0;letter-spacing:1px">' + bizum + '</span><span style="font-size:12px;color:#666"> · A nombre de <em>SM Academia</em></span></p>'
    : '';

  return '<div style="font-family:Arial,sans-serif;max-width:580px;margin:0 auto;color:#222">'
  + '<div style="background:linear-gradient(135deg,#1b5e20 0%,#2e7d32 60%,#43a047 100%);padding:32px;border-radius:12px 12px 0 0;text-align:center">'
  +   '<p style="color:#a5d6a7;font-size:12px;letter-spacing:2px;text-transform:uppercase;margin:0 0 8px">SM Academia · Campus de Navidad 2026</p>'
  +   '<h1 style="color:#fff;margin:0;font-size:28px;font-weight:700">🎄 ¡Plaza confirmada!</h1>'
  + '</div>'
  + '<div style="background:#fafafa;padding:32px;border:1px solid #e8e8e8;border-top:none;border-radius:0 0 12px 12px">'
  +   '<p style="font-size:16px;line-height:1.6">Hola, familia <strong>' + familia + '</strong>:</p>'
  +   '<p style="font-size:15px;line-height:1.6;color:#333">Nos alegra confirmaros que <strong>' + alumno + '</strong> tiene plaza reservada en el <strong>Campus de Navidad 2026</strong> en <strong>' + ubicacion + '</strong>. ¡Gracias por vuestra confianza e interés, es un placer teneros con nosotros!</p>'
  +   '<div style="background:#fff;border:1px solid #e0e0e0;border-left:4px solid #2e7d32;border-radius:6px;padding:20px;margin:24px 0">'
  +     '<h3 style="margin:0 0 14px;color:#1b5e20;font-size:15px">📋 Datos del campus</h3>'
  +     '<table style="border-collapse:collapse;width:100%;font-size:14px">'
  +       '<tr><td style="padding:5px 10px 5px 0;color:#666">📍 Lugar</td><td style="padding:5px 0;font-weight:600">' + ubicacion + '</td></tr>'
  +       fechaRow
  +       '<tr><td style="padding:5px 10px 5px 0;color:#666">⏰ Horario</td><td style="padding:5px 0;font-weight:600">09:00 — 13:00 h</td></tr>'
  +       '<tr><td style="padding:5px 10px 5px 0;color:#666">🎭 Modalidad</td><td style="padding:5px 0;font-weight:600">' + nombreAct + '</td></tr>'
  +       precioRow
  +       '<tr><td style="padding:5px 10px 5px 0;color:#666;font-size:12px">🔖 Ref.</td><td style="padding:5px 0;font-size:12px;color:#888">' + refInsc + '</td></tr>'
  +     '</table>'
  +   '</div>'
  +   '<div style="background:#e8f5e9;border-radius:6px;padding:16px 20px;margin:0 0 24px">'
  +     actividadesHtml
  +   '</div>'
  +   '<div style="background:#fff;border:1px solid #e0e0e0;border-left:4px solid #1565c0;border-radius:6px;padding:20px;margin:0 0 24px">'
  +     '<h3 style="margin:0 0 14px;color:#1565c0;font-size:15px">💳 Formas de pago</h3>'
  +     bizumRow
  +     ibanRow
  +     stripeBtn
  +     '<p style="margin:14px 0 0;font-size:12px;color:#888">Envíanos el justificante a <a href="mailto:direccion@sm-academia.com" style="color:#1565c0">direccion@sm-academia.com</a>.</p>'
  +   '</div>'
  +   '<p style="font-size:14px;line-height:1.7;color:#555">Este diciembre va a ser especial. Vuestros hijos e hijas van a vivir una experiencia única, con mucha energía, nuevos amigos y aprendizajes que se quedan para siempre. ¡En SM Academia estamos deseando recibirlos! 🌟</p>'
  +   '<p style="font-size:14px;color:#555">Cualquier duda, estamos en <a href="mailto:direccion@sm-academia.com" style="color:#2e7d32">direccion@sm-academia.com</a>.</p>'
  +   '<p style="margin-top:28px;font-size:14px"><strong>' + cierreTexto + '</strong><br><span style="color:#666">Samy y el equipo de SM Academia</span></p>'
  +   '<hr style="border:none;border-top:1px solid #e0e0e0;margin:28px 0 16px">'
  +   '<p style="font-size:11px;color:#aaa;margin:0">SM Academia · Campus de Navidad 2026 · <a href="https://academiasmfutbol.github.io/sistema/" style="color:#aaa">Portal de familias</a></p>'
  + '</div>'
  + '</div>';
}

// ===========================================================================
//  FIRMA PROTOCOLO DE ACOSO
// ===========================================================================
function firmarProtocolo_(body) {
  var book  = ss_();
  var sheet = book.getSheetByName('FIRMAS_PROTOCOLO');
  if (!sheet) {
    sheet = book.insertSheet('FIRMAS_PROTOCOLO');
    sheet.appendRow(['ID_FIRMA','ID_MONITOR','NOMBRE','APELLIDOS','DNI','EMAIL','FECHA_FIRMA','VERSION_DOC','DISPOSITIVO']);
    sheet.getRange(1,1,1,9).setFontWeight('bold');
  }
  var id = 'FP' + Date.now();
  sheet.appendRow([
    id,
    body.id        || '',
    body.nombre    || '',
    body.apellidos || '',
    body.dni       || '',
    body.email     || '',
    new Date().toISOString(),
    body.version   || '2026-10-09',
    body.dispositivo || ''
  ]);
  return { ok: true, id: id };
}
