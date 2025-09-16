from flask import Flask, render_template, request, jsonify, redirect, url_for
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager, UserMixin, login_user, logout_user, login_required, current_user
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
import os

app = Flask(__name__)
app.config['SECRET_KEY'] = "una_clave_secreta_muy_segura"
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///cafeteria.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)
login_manager = LoginManager(app)
login_manager.login_view = "login_page"

# --- BASE DE DATOS

class User(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    password_hash = db.Column(db.String(200), nullable=False)
    role = db.Column(db.String(20), nullable=False)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

class Producto(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nombre = db.Column(db.String(100), nullable=False)
    categoria = db.Column(db.String(50))
    precio = db.Column(db.Float, nullable=False)

class Pedido(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    cliente = db.Column(db.String(100))
    descripcion = db.Column(db.Text)
    total = db.Column(db.Float)
    fecha = db.Column(db.DateTime, default=datetime.utcnow)
  
    items = db.relationship("PedidoItem", backref="pedido", cascade="all, delete-orphan")

class Mesa(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    numero = db.Column(db.Integer, unique=True, nullable=False)
    estado = db.Column(db.String(20), default="Libre")
    
    # AÑADIDO: Campos para guardar los detalles de la reserva
    cliente_reserva = db.Column(db.String(100), nullable=True)
    personas_reserva = db.Column(db.Integer, nullable=True)
    fecha_hora_reserva = db.Column(db.DateTime, nullable=True)

class PedidoItem(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    pedido_id = db.Column(db.Integer, db.ForeignKey("pedido.id"), nullable=False)
    producto_id = db.Column(db.Integer, db.ForeignKey("producto.id"), nullable=False)
    cantidad = db.Column(db.Integer, default=1)
    producto = db.relationship("Producto")

class Factura(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    pedido_id = db.Column(db.Integer, db.ForeignKey("pedido.id"))
    total = db.Column(db.Float, nullable=False)
    metodo_pago = db.Column(db.String(20))
    fecha = db.Column(db.DateTime, default=datetime.utcnow)
    pedido = db.relationship("Pedido")

@login_manager.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id))



@app.route("/")
def home():
    if current_user.is_authenticated:
        return redirect(url_for("dashboard_page"))
    return redirect(url_for("login_page"))

@app.route("/login")
def login_page():
    return render_template("index.html")


@app.route("/dashboard")
@login_required
def dashboard_page():
    if current_user.role == "cliente":
        return render_template("dashboard_cliente.html", user=current_user)
    return render_template("dashboard.html", user=current_user)


@app.route("/api/login", methods=["POST"])
def api_login():
    data = request.get_json()
    if not data or not data.get("username") or not data.get("password"):
        return jsonify({"success": False, "message": "Usuario y contraseña requeridos"}), 400
    
    user = User.query.filter_by(username=data["username"]).first()
    if user and user.check_password(data["password"]):
        login_user(user)
        return jsonify({"success": True})
    return jsonify({"success": False, "message": "Credenciales inválidas"}), 401

@app.route("/api/logout")
@login_required
def api_logout():
    logout_user()
    return jsonify({"success": True})

@app.route("/api/menu", methods=["GET"])
@login_required
def api_menu():
    productos = Producto.query.all()
    return jsonify([{"id": p.id, "nombre": p.nombre, "categoria": p.categoria, "precio": p.precio} for p in productos])


@app.route("/api/mesas", methods=["GET"])
@login_required
def api_mesas():
    mesas = Mesa.query.order_by(Mesa.numero).all()
    return jsonify([{
        "id": m.id, 
        "numero": m.numero, 
        "estado": m.estado,
        
        "reserva": {
            "cliente": m.cliente_reserva,
            "personas": m.personas_reserva,
            "fecha_hora": m.fecha_hora_reserva.strftime('%Y-%m-%d %H:%M') if m.fecha_hora_reserva else None
        } if m.estado == 'Reservada' else None
    } for m in mesas])


@app.route("/api/mesas/<int:id>", methods=["PUT"])
@login_required
def api_actualizar_mesa(id):
    mesa = db.session.get(Mesa, id)
    if not mesa:
        return jsonify({"error": "Mesa no encontrada"}), 404
        
    data = request.json
    nuevo_estado = data.get("estado")
    
    if nuevo_estado not in ["Libre", "Ocupada", "Reservada"]:
        return jsonify({"error": "Estado no válido"}), 400

    mesa.estado = nuevo_estado
    
    if nuevo_estado == "Reservada":
        try:
            
            fecha_str = data.get("fecha")
            hora_str = data.get("hora")
            mesa.fecha_hora_reserva = datetime.strptime(f"{fecha_str} {hora_str}", '%Y-%m-%d %H:%M')
            mesa.cliente_reserva = data.get("cliente")
            mesa.personas_reserva = data.get("personas")
        except (ValueError, TypeError):
             return jsonify({"error": "Formato de fecha u hora inválido"}), 400
    else:
        
        mesa.cliente_reserva = None
        mesa.personas_reserva = None
        mesa.fecha_hora_reserva = None
        
    db.session.commit()
    return jsonify({"message": "Mesa actualizada"}), 200



@app.route("/api/pedidos", methods=["GET", "POST"])
@login_required
def api_pedidos():
    if request.method == "GET":
        pedidos = Pedido.query.order_by(Pedido.fecha.desc()).all()
        return jsonify([{
            "id": p.id,
            "cliente": p.cliente,
            "total": p.total,
            "fecha": p.fecha.isoformat(),
            "descripcion": p.descripcion  
        } for p in pedidos])

    if request.method == "POST":
        data = request.get_json()
        if not data or "items" not in data or not data["items"]:
            return jsonify({"error": "Se requieren items para crear un pedido"}), 400

        
        cliente_nombre = data.get('cliente') or current_user.username
        
        # Iniciartransacción
        try:
            nuevo_pedido = Pedido(cliente=cliente_nombre, total=0, descripcion="")
            db.session.add(nuevo_pedido)
            db.session.flush() 

            total_calculado = 0
            descripcion_items = []

            for item_data in data["items"]:
                producto = db.session.get(Producto, item_data["id"])
                if not producto:
                    db.session.rollback()
                    return jsonify({"error": f"Producto con ID {item_data['id']} no encontrado."}), 404
                
                cantidad = item_data.get("cantidad", 1)
                total_calculado += producto.precio * cantidad
                descripcion_items.append(f"{producto.nombre} x{cantidad}")

                # Crear el item del pedido
                pedido_item = PedidoItem(
                    pedido_id=nuevo_pedido.id,
                    producto_id=producto.id,
                    cantidad=cantidad
                )
                db.session.add(pedido_item)

            # Actualizar el pedido con el total y descripción final
            nuevo_pedido.total = total_calculado
            nuevo_pedido.descripcion = ", ".join(descripcion_items)
            
            db.session.commit() # Confirmar la transacción
            return jsonify({"id": nuevo_pedido.id, "message": "Pedido creado con éxito"}), 201

        except Exception as e:
            db.session.rollback() 
            return jsonify({"error": str(e)}), 500

# eliminar un pedido específico 
@app.route("/api/pedidos/<int:pedido_id>", methods=["DELETE"])
@login_required
def api_eliminar_pedido(pedido_id):
    """
    DELETE: Elimina un pedido existente y sus items asociados.
    """
    pedido = db.session.get(Pedido, pedido_id)
    if not pedido:
        return jsonify({"error": "Pedido no encontrado"}), 404
    
    try:
        db.session.delete(pedido)
        db.session.commit()
        return jsonify({"message": f"Pedido {pedido_id} eliminado con éxito."}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@app.route("/api/login_cliente", methods=["POST"])
def api_login_cliente():
    user = User.query.filter_by(username="cliente").first()
    if not user:
        return jsonify({"success": False, "message": "Usuario cliente no existe"}), 404
    login_user(user)
    return jsonify({"success": True, "role": "cliente"})


# --- API FACTURACIÓN ---

@app.route("/api/facturas", methods=["GET", "POST"])
@login_required
def api_facturas():
    if request.method == "GET":
        facturas = Factura.query.order_by(Factura.fecha.desc()).all()
        return jsonify([{
            "id": f.id,
            "pedido_id": f.pedido_id,
            "cliente": f.pedido.cliente if f.pedido else "N/A",
            "total": f.total,
            "metodo_pago": f.metodo_pago,
            "fecha": f.fecha.isoformat(),
            "descripcion": f.pedido.descripcion if f.pedido else "N/A"
        } for f in facturas])

    if request.method == "POST":
        data = request.get_json()
        if not data or "pedido_id" not in data:
            return jsonify({"error": "Se requiere pedido_id para crear una factura"}), 400

        pedido_id = data["pedido_id"]
        metodo_pago = data.get("metodo_pago", "Efectivo")
        
        # Verificar que el pedido existe
        pedido = db.session.get(Pedido, pedido_id)
        if not pedido:
            return jsonify({"error": "Pedido no encontrado"}), 404
        
        # Verificar que no existe ya una factura para este pedido
        factura_existente = Factura.query.filter_by(pedido_id=pedido_id).first()
        if factura_existente:
            return jsonify({"error": "Ya existe una factura para este pedido"}), 400

        try:
            nueva_factura = Factura(
                pedido_id=pedido_id,
                total=pedido.total,
                metodo_pago=metodo_pago
            )
            db.session.add(nueva_factura)
            db.session.commit()
            
            return jsonify({
                "id": nueva_factura.id,
                "message": "Factura creada con éxito"
            }), 201
            
        except Exception as e:
            db.session.rollback()
            return jsonify({"error": str(e)}), 500


@app.route("/api/facturas/<int:factura_id>", methods=["DELETE"])
@login_required
def api_eliminar_factura(factura_id):
    factura = db.session.get(Factura, factura_id)
    if not factura:
        return jsonify({"error": "Factura no encontrada"}), 404
    
    try:
        db.session.delete(factura)
        db.session.commit()
        return jsonify({"message": f"Factura {factura_id} eliminada con éxito"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


@app.route("/api/pedidos/sin-facturar", methods=["GET"])
@login_required
def api_pedidos_sin_facturar():
    """Obtiene pedidos que no tienen factura asociada"""
    pedidos = Pedido.query.outerjoin(Factura).filter(Factura.id.is_(None)).order_by(Pedido.fecha.desc()).all()
    return jsonify([{
        "id": p.id,
        "cliente": p.cliente,
        "total": p.total,
        "fecha": p.fecha.isoformat(),
        "descripcion": p.descripcion
    } for p in pedidos])


# --- API REPORTES DE VENTAS ---

@app.route("/api/reportes/estadisticas", methods=["GET"])
@login_required
def api_estadisticas():
    """Obtiene estadísticas de ventas"""
    from datetime import datetime, timedelta
    
    hoy = datetime.now().date()
    inicio_semana = hoy - timedelta(days=hoy.weekday())
    inicio_mes = hoy.replace(day=1)
    
    # Pedidos de hoy
    pedidos_hoy = Pedido.query.filter(db.func.date(Pedido.fecha) == hoy).count()
    
    # Pedidos de la semana
    pedidos_semana = Pedido.query.filter(
        db.func.date(Pedido.fecha) >= inicio_semana
    ).count()
    
    # Pedidos del mes
    pedidos_mes = Pedido.query.filter(
        db.func.date(Pedido.fecha) >= inicio_mes
    ).count()
    
    # Ingresos del día (solo pedidos de hoy)
    ingresos_hoy = db.session.query(db.func.sum(Pedido.total)).filter(
        db.func.date(Pedido.fecha) == hoy
    ).scalar() or 0
    
    return jsonify({
        "pedidos_hoy": pedidos_hoy,
        "pedidos_semana": pedidos_semana,
        "pedidos_mes": pedidos_mes,
        "ingresos_totales": float(ingresos_hoy)  # Cambiado para mostrar ingresos del día
    })


@app.route("/api/reportes/historial", methods=["GET"])
@login_required
def api_historial_ventas():
    """Obtiene historial de ventas con información de facturas, filtrado por fecha"""
    from datetime import datetime
    
    # Obtener fecha del query parameter, por defecto hoy
    fecha_param = request.args.get('fecha')
    if fecha_param:
        try:
            fecha_filtro = datetime.strptime(fecha_param, '%Y-%m-%d').date()
        except ValueError:
            return jsonify({"error": "Formato de fecha inválido. Use YYYY-MM-DD"}), 400
    else:
        fecha_filtro = datetime.now().date()
    
    # Filtrar facturas por fecha
    facturas = Factura.query.join(Pedido).filter(
        db.func.date(Factura.fecha) == fecha_filtro
    ).order_by(Factura.fecha.desc()).all()
    
    return jsonify([{
        "id_pedido": f.pedido_id,
        "nombre_cliente": f.pedido.cliente or "Consumidor Final",
        "metodo_pago": f.metodo_pago,
        "monto_final": float(f.total),
        "fecha": f.fecha.isoformat()
    } for f in facturas])


@app.route("/api/reportes/ventas-diarias", methods=["GET"])
@login_required
def api_ventas_diarias():
    """Obtiene ventas del día actual"""
    from datetime import datetime
    
    hoy = datetime.now().date()
    facturas_hoy = Factura.query.join(Pedido).filter(
        db.func.date(Factura.fecha) == hoy
    ).all()
    
    total_pedidos = len(facturas_hoy)
    ingresos_dia = sum(f.total for f in facturas_hoy)
    
    ventas = [{
        "id_pedido": f.pedido_id,
        "cliente": f.pedido.cliente or "Consumidor Final",
        "metodo_pago": f.metodo_pago,
        "total": float(f.total)
    } for f in facturas_hoy]
    
    return jsonify({
        "fecha": hoy.isoformat(),
        "total_pedidos": total_pedidos,
        "ingresos_dia": float(ingresos_dia),
        "ventas": ventas
    })


@app.route("/api/reportes/ventas-mensuales", methods=["GET"])
@login_required
def api_ventas_mensuales():
    """Obtiene estadísticas y productos más vendidos del mes actual"""
    from datetime import datetime
    from collections import defaultdict
    
    hoy = datetime.now().date()
    inicio_mes = hoy.replace(day=1)
    
    # Obtener facturas del mes
    facturas_mes = Factura.query.join(Pedido).filter(
        db.func.date(Factura.fecha) >= inicio_mes
    ).all()
    
    total_pedidos = len(facturas_mes)
    ingresos_mes = sum(f.total for f in facturas_mes)
    
    # Calcular productos más vendidos
    productos_vendidos = defaultdict(lambda: {"cantidad": 0, "ingresos": 0})
    
    for factura in facturas_mes:
        pedido = factura.pedido
        if pedido.descripcion:
            # Parsear la descripción para obtener productos y cantidades
            items = pedido.descripcion.split(", ")
            for item in items:
                if " x" in item:
                    nombre_producto, cantidad_str = item.rsplit(" x", 1)
                    try:
                        cantidad = int(cantidad_str)
                        precio_unitario = pedido.total / sum(int(i.rsplit(" x", 1)[1]) for i in items if " x" in i)
                        ingresos_producto = precio_unitario * cantidad
                        
                        productos_vendidos[nombre_producto]["cantidad"] += cantidad
                        productos_vendidos[nombre_producto]["ingresos"] += ingresos_producto
                    except (ValueError, ZeroDivisionError):
                        continue
    
    # Ordenar productos por cantidad vendida
    productos_ordenados = sorted(
        productos_vendidos.items(),
        key=lambda x: x[1]["cantidad"],
        reverse=True
    )[:5]  # Top 5 productos
    
    return jsonify({
        "mes": hoy.strftime("%B %Y"),
        "periodo": f"{inicio_mes.strftime('%d/%m/%Y')} - {hoy.strftime('%d/%m/%Y')}",
        "total_pedidos": total_pedidos,
        "ingresos_mes": float(ingresos_mes),
        "productos_vendidos": [
            {
                "producto": nombre,
                "cantidad": data["cantidad"],
                "ingresos": round(data["ingresos"], 2)
            }
            for nombre, data in productos_ordenados
        ]
    })


def init_db():
    with app.app_context():
        # Crear todas las tablas si no existen
        db.create_all()
        
        # Usuarios de prueba (gerente y encargado)
        if User.query.count() == 0:
            usuarios = [
                ("gerente", "1234", "gerente"),
                ("encargado", "1234", "encargado")
            ]
            for u, p, r in usuarios:
                user = User(username=u, role=r)
                user.set_password(p)
                db.session.add(user)

        # Cliente genérico
        if User.query.filter_by(username="cliente").first() is None:
            cliente = User(username="cliente", role="cliente")
            db.session.add(cliente)

        # Productos de ejemplo
        if Producto.query.count() == 0:
            productos = [
                ("Café Latte", "Bebidas", 2.5),
                ("Tostada con aguacate", "Comidas", 3.5),
                ("Brownie de chocolate", "Postres", 2.8),
                ("Jugo de Naranja", "Bebidas", 2.0)
            ]
            for n, c, pr in productos:
                db.session.add(Producto(nombre=n, categoria=c, precio=pr))

        db.session.commit()


if __name__ == "__main__":
    init_db()
    app.run(debug=True)