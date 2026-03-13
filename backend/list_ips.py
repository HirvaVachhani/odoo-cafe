
import socket

def get_ip_addresses():
    hostname = socket.gethostname()
    try:
        # gethostbyname_ex returns (hostname, aliases, ip_list)
        _, _, ip_list = socket.gethostbyname_ex(hostname)
        print("Available IPs:")
        for ip in ip_list:
            print(f"- {ip}")
    except Exception as e:
        print(f"Error getting IPs: {e}")

if __name__ == '__main__':
    get_ip_addresses()
