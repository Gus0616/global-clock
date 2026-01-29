import React, { useState, useEffect } from 'react';
import './App.css';

const COMMON_ZONES = [
  { label: "Tiempo Universal (UTC)", iana: "UTC", abbr: "UTC" },
  { label: "Londres (UK)", iana: "Europe/London", abbr: "GMT/BST" },
  { label: "Europa Central (Madrid/Paris)", iana: "Europe/Madrid", abbr: "CET" },
  { label: "Nueva York (USA Este)", iana: "America/New_York", abbr: "EST" },
  { label: "Ciudad de México (Centro)", iana: "America/Mexico_City", abbr: "CST" },
  { label: "Los Angeles (USA Pacífico)", iana: "America/Los_Angeles", abbr: "PST" },
  { label: "Buenos Aires (Argentina)", iana: "America/Argentina/Buenos_Aires", abbr: "ART" },
  { label: "Tokio (Japón)", iana: "Asia/Tokyo", abbr: "JST" },
  { label: "India", iana: "Asia/Kolkata", abbr: "IST" },
  { label: "Sydney (Australia)", iana: "Australia/Sydney", abbr: "AEST" },
];

const TimeZoneConverter = () => {
  // --- ESTADO GENERAL ---
  const [now, setNow] = useState(new Date());
  const [userZone, setUserZone] = useState(() => {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone; }
    catch (e) { return "UTC"; }
  });

  // --- ESTADO DEL PLANIFICADOR DE JUNTAS ---
  const [meetingTime, setMeetingTime] = useState("09:00");
  const [meetingZone, setMeetingZone] = useState("America/New_York");
  const [calculatedLocalTime, setCalculatedLocalTime] = useState("");

  // Reloj en vivo
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // --- LÓGICA DE CONVERSIÓN ---
  useEffect(() => {
    calculateLocalMeetingTime();
  }, [meetingTime, meetingZone, userZone]);

  const calculateLocalMeetingTime = () => {
    if (!meetingTime) return;

    try {
      const baseDate = new Date();
      const [hours, minutes] = meetingTime.split(':').map(Number);
      baseDate.setHours(hours, minutes, 0, 0);

      const remoteOffset = getOffsetInMinutes(meetingZone, baseDate);
      const localOffset = getOffsetInMinutes(userZone, baseDate);
      const totalDiffMinutes = localOffset - remoteOffset;

      const finalDate = new Date(baseDate.getTime() + (totalDiffMinutes * 60000));

      setCalculatedLocalTime(
        new Intl.DateTimeFormat('es-MX', {
          hour: '2-digit', minute: '2-digit', hour12: true
        }).format(finalDate)
      );
    } catch (error) {
      setCalculatedLocalTime("Error");
    }
  };

  const getOffsetInMinutes = (timeZone, date) => {
    const format = new Intl.DateTimeFormat('en-US', {
      timeZone, timeZoneName: 'longOffset'
    });
    const parts = format.formatToParts(date);
    const offsetString = parts.find(p => p.type === 'timeZoneName').value;
    if (offsetString === 'GMT') return 0;
    const match = offsetString.match(/GMT([+-])(\d{1,2}):?(\d{2})?/);
    if (!match) return 0;
    const sign = match[1] === '+' ? 1 : -1;
    const hours = parseInt(match[2], 10);
    const minutes = match[3] ? parseInt(match[3], 10) : 0;
    return sign * ((hours * 60) + minutes);
  };

  // --- HELPERS VISUALES ---
  const formatTime = (date, timeZone) => {
    try {
      return new Intl.DateTimeFormat('es-MX', {
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true, timeZone
      }).format(date);
    } catch (e) { return "--:--:--"; }
  };

  const formatDate = (date, timeZone) => {
    return new Intl.DateTimeFormat('es-MX', {
      weekday: 'short', day: 'numeric', month: 'short', timeZone
    }).format(date);
  };

  return (
    <div className="container">
      <h1 className="title">🕑 Monitor de Zonas Horarias</h1>

      {/* SECCIÓN 1: Selector de Usuario */}
      <div className="card">
        <label className="label">Estás viendo horarios para:</label>
        <select
          value={userZone}
          onChange={(e) => setUserZone(e.target.value)}
          className="select"
        >
          <option value={userZone}>{userZone} (Detectada)</option>
          <hr />
          {COMMON_ZONES.map((zone) => (
            <option key={zone.iana} value={zone.iana}>{zone.label}</option>
          ))}
        </select>
        <div className="mainClock">
          <span className="clockLabel">Tu hora actual:</span>
          <span className="clockTime">{formatTime(now, userZone)}</span>
        </div>
      </div>

      {/* --- NUEVA SECCIÓN: PLANIFICADOR DE JUNTAS --- */}
      {/* Usamos la clase combinada: "card" (base) + "card-blue-border" (borde azul) */}
      <div className="card card-blue-border">
        {/* Agregué un estilo en línea mínimo solo para el color del título, 
            o puedes agregar una clase .blueTitle en tu CSS */}
        <h3 style={{ marginTop: 0, color: '#2980b9' }}>📅 Planificador de Juntas</h3>
        <p style={{ fontSize: '0.9rem', color: '#666' }}>
          Si una junta es a esta hora en otro país... ¿a qué hora es para mí?
        </p>

        <div className="calculatorRow">
          {/* Input: Hora Remota */}
          <div className="calcGroup">
            <label className="miniLabel">Hora de la Junta</label>
            <input
              type="time"
              value={meetingTime}
              onChange={(e) => setMeetingTime(e.target.value)}
              className="inputTime"
            />
          </div>

          {/* Input: Zona Remota */}
          <div className="calcGroup">
            <label className="miniLabel">Zona Horaria (Origen)</label>
            <select
              value={meetingZone}
              onChange={(e) => setMeetingZone(e.target.value)}
              className="selectCompact"
            >
              {COMMON_ZONES.map((zone) => (
                <option key={zone.iana} value={zone.iana}>{zone.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="resultBox">
          <span style={{ fontSize: '0.9rem' }}>En tu horario local ({userZone}) serán las:</span>
          <div className="resultTime">{calculatedLocalTime}</div>
        </div>
      </div>

      {/* SECCIÓN 3: Tabla */}
      <div className="tableContainer">
        <h3 className="subtitle">Reloj Mundial en Tiempo Real</h3>
        <table className="table">
          <thead>
            <tr className="headerRow">
              <th className="th">Región</th>
              <th className="th">Zona</th>
              <th className="th">Hora</th>
              <th className="th">Fecha</th>
            </tr>
          </thead>
          <tbody>
            {COMMON_ZONES.map((zone) => {
              const isSelected = zone.iana === userZone;
              return (
                <tr key={zone.iana} className={isSelected ? "activeRow" : "row"}>
                  <td className="td">{isSelected ? "📍 " : ""}{zone.label}</td>
                  <td className="td"><span className="badge">{zone.abbr}</span></td>
                  <td className="td timeCell">{formatTime(now, zone.iana)}</td>
                  <td className="tdDate">{formatDate(now, zone.iana)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TimeZoneConverter;