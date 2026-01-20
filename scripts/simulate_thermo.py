import numpy as np
import matplotlib.pyplot as plt
import argparse
import json
from scipy.integrate import odeint

# Constants
k_B = 1.380649e-23  # Boltzmann constant (J/K)
R = 8.314  # Gas constant (J/mol·K)

class ThermodynamicsSimulator:
    def __init__(self, initial_entropy=1000, temperature=300, system_type='isolated'):
        self.S0 = initial_entropy  # Initial entropy (ERU proxy)
        self.T = temperature  # Temperature (K)
        self.system_type = system_type  # 'isolated', 'closed', 'open'
        self.history = []

    def clausius_entropy(self, heat_flow, time_steps):
        """Calculate entropy change via Clausius inequality."""
        S = self.S0
        entropy_changes = []
        for Q in heat_flow:
            dS = Q / self.T if Q > 0 else 0  # Reversible approximation
            S += dS
            entropy_changes.append(dS)
        return S, entropy_changes

    def gibbs_free_energy(self, enthalpy_change, entropy_change):
        """Calculate Gibbs free energy."""
        return enthalpy_change - self.T * entropy_change

    def computational_entropy(self, code_complexity, operations):
        """Estimate computational entropy (Landauer's principle)."""
        bits_erased = code_complexity * operations
        energy_dissipated = k_B * self.T * np.log(2) * bits_erased
        return energy_dissipated / 1e-9  # Convert to ERU (nano-joules proxy)

    def simulate_evolution(self, time_span, heat_input=lambda t: 100 * np.sin(t), work_output=50):
        """Simulate entropy evolution over time."""
        def dS_dt(S, t):
            Q = heat_input(t)
            W = work_output
            if self.system_type == 'isolated':
                return Q / self.T
            elif self.system_type == 'closed':
                return (Q - W) / self.T
            else:  # open
                return (Q - W) / self.T + np.random.normal(0, 10)  # External influence

        time = np.linspace(0, time_span, 100)
        S_evolution = odeint(dS_dt, self.S0, time)
        self.history = list(zip(time, S_evolution.flatten()))
        return self.history

    def check_equilibrium(self, threshold=1050):
        """Check if system is in homeostasis."""
        if not self.history:
            return False
        final_S = self.history[-1][1]
        return self.S0 - 50 <= final_S <= threshold

    def plot_results(self, save_path=None):
        """Plot entropy over time."""
        if not self.history:
            print("No simulation data. Run simulate_evolution first.")
            return
        times, entropies = zip(*self.history)
        plt.figure(figsize=(10, 6))
        plt.plot(times, entropies, label='Entropy (ERU)')
        plt.axhline(y=self.S0, color='r', linestyle='--', label='Initial Entropy')
        plt.xlabel('Time')
        plt.ylabel('Entropy')
        plt.title('Thermodynamics Simulation: Entropy Evolution')
        plt.legend()
        plt.grid(True)
        if save_path:
            plt.savefig(save_path)
        plt.show()

    def export_data(self, filepath='thermo_simulation.json'):
        """Export simulation data."""
        data = {
            'initial_entropy': self.S0,
            'temperature': self.T,
            'system_type': self.system_type,
            'history': self.history,
            'equilibrium': self.check_equilibrium()
        }
        with open(filepath, 'w') as f:
            json.dump(data, f, indent=4)
        print(f"Data exported to {filepath}")

def main():
    parser = argparse.ArgumentParser(description='Thermodynamics Simulator for PHD')
    parser.add_argument('--entropy', type=float, default=1000, help='Initial entropy')
    parser.add_argument('--temp', type=float, default=300, help='Temperature (K)')
    parser.add_argument('--type', choices=['isolated', 'closed', 'open'], default='isolated', help='System type')
    parser.add_argument('--time', type=float, default=10, help='Simulation time span')
    parser.add_argument('--plot', action='store_true', help='Generate plot')
    parser.add_argument('--export', type=str, help='Export data to JSON file')
    args = parser.parse_args()

    sim = ThermodynamicsSimulator(args.entropy, args.temp, args.type)
    sim.simulate_evolution(args.time)
    
    print(f"Final Entropy: {sim.history[-1][1]:.2f} ERU")
    print(f"Equilibrium Achieved: {sim.check_equilibrium()}")
    
    if args.plot:
        sim.plot_results(args.export.replace('.json', '.png') if args.export else None)
    
    if args.export:
        sim.export_data(args.export)

if __name__ == '__main__':
    main()
