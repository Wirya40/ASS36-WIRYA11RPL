"use client";

import { useState, useEffect } from "react";
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  Popconfirm,
  message,
  Spin,
  ConfigProvider,
} from "antd";
import "antd/dist/reset.css"; // ✅ Import Ant Design styles for App Router

// ✅ Local mock student data
let localStudents = [
  { id: 1, name: "John Doe", email: "john@example.com", phone: "08123456789" },
  { id: 2, name: "Jane Smith", email: "jane@example.com", phone: "08987654321" },
];

// ✅ Fake API simulation with random failure
function simulateNetworkDelay(successCallback) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (Math.random() < 0.1) reject(new Error("Simulated network error"));
      else resolve(successCallback());
    }, 500);
  });
}

async function getStudents() {
  return simulateNetworkDelay(() => localStudents);
}

async function addStudent(data) {
  return simulateNetworkDelay(() => {
    const newId = localStudents.length
      ? Math.max(...localStudents.map((s) => s.id)) + 1
      : 1;
    const newStudent = { id: newId, ...data };
    localStudents.push(newStudent);
    return newStudent;
  });
}

async function updateStudent(id, data) {
  return simulateNetworkDelay(() => {
    const index = localStudents.findIndex((s) => s.id === id);
    if (index === -1) throw new Error("Student not found");
    localStudents[index] = { ...localStudents[index], ...data };
    return localStudents[index];
  });
}

async function deleteStudent(id) {
  return simulateNetworkDelay(() => {
    localStudents = localStudents.filter((s) => s.id !== id);
    return { success: true };
  });
}

export default function StudentsPage() {
  const [students, setStudents] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);

  // ✅ Mount message API in browser context
  const [messageApi, contextHolder] = message.useMessage();

  useEffect(() => {
    fetchStudents();
  }, []);

  async function fetchStudents() {
    try {
      setLoading(true);
      const data = await getStudents();
      setStudents(data);
      setFiltered(data);
      messageApi.success("✅ Students loaded successfully!");
    } catch (err) {
      console.error(err);
      messageApi.error("❌ Failed to load students!");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const lower = search.toLowerCase();
    setFiltered(students.filter((s) => s.name.toLowerCase().includes(lower)));
  }, [search, students]);

  const openModal = (student = null) => {
    setEditingStudent(student);
    setIsModalOpen(true);
    form.setFieldsValue(student || { name: "", email: "", phone: "" });
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);

      if (editingStudent) {
        const updated = await updateStudent(editingStudent.id, values);
        setStudents((prev) =>
          prev.map((s) => (s.id === updated.id ? updated : s))
        );
        messageApi.success("✅ Student updated successfully!");
      } else {
        const newStudent = await addStudent(values);
        setStudents((prev) => [...prev, newStudent]);
        messageApi.success("🎉 Student added successfully!");
      }

      setIsModalOpen(false);
      form.resetFields();
    } catch (err) {
      console.error(err);
      messageApi.error("❌ Operation failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      setLoading(true);
      await deleteStudent(id);
      setStudents((prev) => prev.filter((s) => s.id !== id));
      messageApi.success("🗑️ Student deleted successfully!");
    } catch (err) {
      console.error(err);
      messageApi.error("❌ Delete failed!");
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { title: "ID", dataIndex: "id", key: "id", width: "10%" },
    { title: "Name", dataIndex: "name", key: "name", width: "25%" },
    { title: "Email", dataIndex: "email", key: "email", width: "30%" },
    { title: "Phone", dataIndex: "phone", key: "phone", width: "20%" },
    {
      title: "Actions",
      key: "actions",
      render: (_, record) => (
        <>
          <Button
            type="default"
            onClick={() => openModal(record)}
            style={{ marginRight: 8 }}
          >
            Edit
          </Button>
          <Popconfirm
            title="Are you sure to delete this student?"
            onConfirm={() => handleDelete(record.id)}
            okText="Yes"
            cancelText="No"
          >
            <Button danger>Delete</Button>
          </Popconfirm>
        </>
      ),
    },
  ];

  return (
    <ConfigProvider>
      {contextHolder}
      <div style={{ padding: 24 }}>
        <h1 style={{ fontSize: 22, marginBottom: 16 }}>
          🎓 Student Management (All-in-One)
        </h1>

        <Input
          placeholder="Search by student name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ marginBottom: 16, width: 300 }}
        />

        <Button
          type="primary"
          onClick={() => openModal(null)}
          style={{ marginLeft: 16 }}
        >
          ➕ Add Student
        </Button>

        <Spin spinning={loading}>
          <Table
            dataSource={filtered}
            columns={columns}
            rowKey="id"
            bordered
            pagination={{ pageSize: 5 }}
            style={{ marginTop: 16 }}
          />
        </Spin>

        <Modal
          title={editingStudent ? "✏️ Edit Student" : "➕ Add Student"}
          open={isModalOpen}
          onCancel={() => {
            setIsModalOpen(false);
            form.resetFields();
          }}
          onOk={handleSubmit}
          okText={editingStudent ? "Update" : "Add"}
        >
          <Form form={form} layout="vertical">
            <Form.Item
              name="name"
              label="Name"
              rules={[{ required: true, message: "Please input the name!" }]}
            >
              <Input placeholder="Enter student name" />
            </Form.Item>
            <Form.Item
              name="email"
              label="Email"
              rules={[{ required: true, message: "Please input the email!" }]}
            >
              <Input placeholder="Enter student email" />
            </Form.Item>
            <Form.Item name="phone" label="Phone">
              <Input placeholder="Enter phone number" />
            </Form.Item>
          </Form>
        </Modal>
      </div>
    </ConfigProvider>
  );
}
