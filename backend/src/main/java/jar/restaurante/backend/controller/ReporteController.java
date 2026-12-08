package jar.restaurante.backend.controller;

import jar.restaurante.backend.dto.IncidenteAbiertoDTO;
import jar.restaurante.backend.dto.OperacionActualReporteDTO;
import jar.restaurante.backend.dto.ResumenCajaDTO;
import jar.restaurante.backend.dto.VentaDiariaDTO;
import jar.restaurante.backend.service.VistasService;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reportes")
public class ReporteController {

    private final VistasService vistasService;

    public ReporteController(VistasService vistasService) {
        this.vistasService = vistasService;
    }

    // Opcional: ?estado=abierta o ?estado=cerrada
    @GetMapping("/cajas")
    public List<ResumenCajaDTO> resumenCajas(@RequestParam(required = false) String estado) {
        return vistasService.listarResumenCajas(estado);
    }

    // Opcional: ?desde=2026-12-01&hasta=2026-12-06
    @GetMapping("/ventas-diarias")
    public List<VentaDiariaDTO> ventasDiarias(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta) {
        return vistasService.listarVentasDiarias(desde, hasta);
    }

    @GetMapping("/incidentes-abiertos")
    public List<IncidenteAbiertoDTO> incidentesAbiertos() {
        return vistasService.listarIncidentesAbiertos();
    }

    @GetMapping("/operacion-actual")
    public OperacionActualReporteDTO operacionActual() {
        return vistasService.obtenerOperacionActual();
    }
}