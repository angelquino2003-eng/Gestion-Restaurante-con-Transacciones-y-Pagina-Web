package jar.restaurante.backend.dto;

import java.util.List;

public class OperacionActualReporteDTO {

    private List<MesaLibreDTO> mesasLibres;
    private List<PedidoCocinaDTO> pedidosCocina;
    private List<PedidoListoDTO> pedidosListos;

    public List<MesaLibreDTO> getMesasLibres() {
        return mesasLibres;
    }

    public void setMesasLibres(List<MesaLibreDTO> mesasLibres) {
        this.mesasLibres = mesasLibres;
    }

    public List<PedidoCocinaDTO> getPedidosCocina() {
        return pedidosCocina;
    }

    public void setPedidosCocina(List<PedidoCocinaDTO> pedidosCocina) {
        this.pedidosCocina = pedidosCocina;
    }

    public List<PedidoListoDTO> getPedidosListos() {
        return pedidosListos;
    }

    public void setPedidosListos(List<PedidoListoDTO> pedidosListos) {
        this.pedidosListos = pedidosListos;
    }
}